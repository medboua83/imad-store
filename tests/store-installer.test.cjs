const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { randomBytes, randomUUID } = require('node:crypto');
const { spawnSync } = require('node:child_process');
const { createProfile } = require('../scripts/create-company-store.cjs');
const { loadProfile } = require('../scripts/run-company-store.cjs');
const root = path.resolve(__dirname, '..');
function configureDatabase(file) {
    const source = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, source.replace('CHANGE_ME', randomBytes(24).toString('hex')));
}
test('Delivery acceptance refuses foreign databases, inherited store targets and profile arguments without exposing credentials', () => {
    for (const value of ['postgresql://user:fictitious-secret@remote.example.invalid/postgres', 'postgresql://user:fictitious-secret@127.0.0.1/store_live', 'invalid-fictitious-secret']) {
        const r = spawnSync(process.execPath, ['scripts/test-client-delivery.cjs'], { cwd: root, env: { PATH: process.env.PATH, IMAD_TEST_POSTGRES_URL: value }, encoding: 'utf8' });
        assert.equal(r.status, 1); assert.doesNotMatch(r.stdout + r.stderr, /fictitious-secret|remote\.example|store_live/);
        assert.match(r.stderr, /Recette refusée/);
    }
    const r = spawnSync(process.execPath, ['scripts/test-client-delivery.cjs', '/private/production.env'], { cwd: root, encoding: 'utf8' });
    assert.equal(r.status, 1); assert.doesNotMatch(r.stdout + r.stderr, /production\.env/);
});
function fixture(fn) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'store-kit-'));
    try {
        const output = path.join(dir, 'private');
        const identity = createProfile({ companyId:randomUUID(),name:'Boutique "Été" $TEST `literal`',origin:'https://boutique.example',output });
        const file = path.join(output, 'store.env');
        configureDatabase(file);
        fn({dir,output,file,identity});
    } finally { fs.rmSync(dir,{recursive:true,force:true}); }
}
test('Two installations use independent identities, database names and private keys; CRM stays paused', () => fixture(({dir,output,file,identity}) => {
    const a = loadProfile(file), crm = JSON.parse(fs.readFileSync(path.join(output,'crm-registration.json')));
    const b = createProfile({companyId:randomUUID(),name:'B',origin:'https://b.example',output:path.join(dir,'b')});
    configureDatabase(path.join(dir,'b/store.env'));
    const second = loadProfile(path.join(dir,'b/store.env'));
    assert.equal(a.vars.STORE_INSTANCE_ID,identity.storeId);
    assert.equal(a.vars.SITE_URL, 'https://boutique.example');
    assert.match(a.vars.DATABASE_URL, /^postgresql:\/\//);
    assert.equal(crm.company_id,identity.companyId); assert.equal(crm.store_id,identity.storeId);
    assert.equal(crm.version,1); assert.match(crm.secret,/^[a-f0-9]{64}$/);
    assert.notEqual(crm.secret,a.vars.DESKCOMM_ENCRYPTION_KEY);
    assert.notEqual(a.vars.DATABASE_URL,second.vars.DATABASE_URL);
    assert.notEqual(a.vars.JWT_SECRET,second.vars.JWT_SECRET);
    assert.notEqual(identity.storeId,b.storeId);
    assert.equal(a.vars.DESKCOMM_HOSTED_DELIVERY_ENABLED,'false');
    assert.equal(a.vars.DESKCOMM_OUTBOX_WORKER_ENABLED,'false');
    assert.equal(a.vars.STORE_DISPLAY_NAME,'Boutique "Été" $TEST `literal`');
    for (const name of ['store.env','crm-registration.json','INSTALLATION.txt']) assert.equal(fs.statSync(path.join(output,name)).mode & 0o777,0o600);
    const cli = spawnSync(process.execPath,['scripts/run-company-store.cjs',file,'check'],{cwd:root,encoding:'utf8'});
    assert.equal(cli.status,0); assert.doesNotMatch(cli.stdout,new RegExp(crm.secret));
    assert.throws(() => createProfile({companyId:identity.companyId,name:'A',origin:'https://a.example',output}));
}));
test('Inherited app credentials and bootstrap password never contaminate the profile', () => fixture(({file}) => {
    const before = process.env.DATABASE_URL;
    process.env.DATABASE_URL='mongodb://production.invalid/real'; process.env.BOOTSTRAP_ADMIN_PASSWORD='private';
    try { const p=loadProfile(file); assert.notEqual(p.env.DATABASE_URL,process.env.DATABASE_URL); assert.equal(p.env.BOOTSTRAP_ADMIN_PASSWORD,undefined); assert.equal(p.env.DOTENV_CONFIG_PATH,file); }
    finally { if(before===undefined) delete process.env.DATABASE_URL; else process.env.DATABASE_URL=before; delete process.env.BOOTSTRAP_ADMIN_PASSWORD; }
}));
test('Standalone profiles require no CRM company or registration secret and cannot enable CRM workers', () => {
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'standalone-kit-'));
    try {
        const output=path.join(dir,'new'), result=createProfile({name:'Boutique autonome',origin:'https://autonome.example',output});
        const file=path.join(output,'store.env'); configureDatabase(file);
        const profile=loadProfile(file), original=fs.readFileSync(file,'utf8');
        assert.equal(result.mode,'standalone'); assert.equal(result.companyId,null);
        assert.equal(profile.vars.CRM_COMPANY_ID,undefined); assert.equal(profile.vars.STORE_SETUP_MODE,'standalone');
        assert.equal(profile.vars.API_UPSTREAM_URL,'http://127.0.0.1:3000');
        assert.equal(profile.vars.HOSTNAME,'127.0.0.1');
        assert.equal(profile.vars.IMAD_TRUST_LOOPBACK_PROXY,'true');
        const quickstart=fs.readFileSync(path.join(output,'INSTALLATION.txt'),'utf8');
        assert.match(quickstart,/migrate\.env migrate/);assert.match(quickstart,/runtime-permissions\.sql/);
        assert.doesNotMatch(quickstart,/store\.env migrate/);
        assert.equal(fs.existsSync(path.join(output,'crm-registration.json')),false);
        for(const patch of ['CRM_COMPANY_ID='+JSON.stringify(randomUUID()),'STORE_SETUP_MODE="unknown"','DESKCOMM_OUTBOX_WORKER_ENABLED="true"']) {
            const key=patch.split('=')[0];fs.writeFileSync(file,original.replace(new RegExp('^'+key+'=.*$','m'),'')+'\n'+patch+'\n');assert.throws(()=>loadProfile(file));
        }
        fs.writeFileSync(file,original);
        const cli=spawnSync(process.execPath,['scripts/create-company-store.cjs','Sans CRM','https://second.example',path.join(dir,'second')],{cwd:root,encoding:'utf8'});
        assert.equal(cli.status,0);assert.doesNotMatch(cli.stdout,/JWT_SECRET|AGE-SECRET|password/i);
    } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});
test('Rejects invalid identities, keys, ports, dates, image exposure and unsafe file permissions', () => fixture(({file,dir}) => {
    const original=fs.readFileSync(file,'utf8');
    for (const [key,value] of [['STORE_INSTANCE_ID','wrong'],['CRM_COMPANY_ID',''],['JWT_SECRET','short'],['PORT','65536'],['CORS_ORIGIN','https://a.example/path'],['DESKCOMM_OUTBOX_MIN_CREATED_AT','invalid'],['UPLOAD_DIR',path.dirname(file)],['DESKCOMM_HOSTED_DELIVERY_ENABLED','yes'],['DATABASE_URL','mongodb://localhost/']]) {
        fs.writeFileSync(file,original.replace(new RegExp(`^${key}=.*$`,'m'),`${key}=${JSON.stringify(value)}`));
        assert.throws(()=>loadProfile(file),key);
    }
    fs.writeFileSync(file,original); fs.chmodSync(file,0o644); assert.throws(()=>loadProfile(file)); fs.chmodSync(file,0o600);
    fs.symlinkSync(file,path.join(dir,'alias.env')); assert.throws(()=>loadProfile(path.join(dir,'alias.env')));
}));
test('Refuses inherited dotenv files before any startup or network access', () => fixture(({dir,file}) => {
    const code = path.join(dir,'code'); fs.mkdirSync(path.join(code,'backend'),{recursive:true}); fs.mkdirSync(path.join(code,'apps/web'),{recursive:true});
    fs.writeFileSync(path.join(code,'.env.example'),'SAFE=example'); assert.ok(loadProfile(file,code));
    fs.writeFileSync(path.join(code,'apps/web/.env.production.local'),'DATABASE_URL=wrong'); assert.throws(()=>loadProfile(file,code));
}));
test('CLI errors never disclose malformed credentials or create an administrator', () => fixture(({file}) => {
    fs.appendFileSync(file,'\nDATABASE_URL="sensitive-invalid-url"\n');
    const cli=spawnSync(process.execPath,['scripts/run-company-store.cjs',file,'admin'],{cwd:root,encoding:'utf8'});
    assert.equal(cli.status,1); assert.doesNotMatch(cli.stderr,/sensitive-invalid-url/);
}));
test('An unconfigured generated profile is refused before every installation action', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'store-draft-'));
    try {
        const output = path.join(dir, 'private');
        createProfile({name:'Brouillon',origin:'https://draft.example',output});
        const file = path.join(output, 'store.env');
        assert.throws(() => loadProfile(file));
        for (const action of ['check','migrate','build','admin','start']) {
            const r = spawnSync(process.execPath,['scripts/run-company-store.cjs',file,action],{cwd:root,encoding:'utf8',timeout:5000});
            assert.equal(r.status,1,action);assert.match(r.stderr,/Installation refusée/);
            assert.doesNotMatch(r.stdout+r.stderr,/CHANGE_ME|postgresql:|draft\.example/);
        }
    } finally { fs.rmSync(dir,{recursive:true,force:true}); }
});
test('Database placeholder variants, absent credentials and malformed encoding are rejected without echoing them', () => fixture(({file}) => {
    const original=fs.readFileSync(file,'utf8');
    for (const credential of ['user:CHANGE_ME','user:change-me','user:%43HANGE%5FME','user:','user','', 'user:broken%ZZ']) {
        fs.writeFileSync(file,original.replace(/^DATABASE_URL=.*$/m,'DATABASE_URL='+JSON.stringify(`postgresql://${credential}@127.0.0.1:9/store_fixture`)));
        assert.throws(()=>loadProfile(file),credential);
    }
}));
test('Access email origin must exactly match the shop origin, including its port', () => fixture(({file}) => {
    const original=fs.readFileSync(file,'utf8');
    for (const origin of ['', 'https://other-shop.example', 'https://boutique.example:8443', 'http://boutique.example',
        'https://boutique.example/', 'https://boutique.example/path', 'https://boutique.example?source=wrong', 'https://user:secret@boutique.example']) {
        fs.writeFileSync(file,original.replace(/^SITE_URL=.*$/m,'SITE_URL='+JSON.stringify(origin)));
        assert.throws(()=>loadProfile(file),origin);
    }
    fs.writeFileSync(file,original.replaceAll('https://boutique.example','https://boutique.example:8443'));
    assert.equal(loadProfile(file).vars.SITE_URL,'https://boutique.example:8443');
}));
test('Two autonomous shops retain independent keys, database credentials and storage, and reject a copied recovery origin', () => {
    const dir=fs.mkdtempSync(path.join(os.tmpdir(),'two-shops-'));
    try {
        const profiles=['a','b'].map(name=>{
            const output=path.join(dir,name);
            createProfile({name:'Boutique '+name,origin:`https://${name}.example.invalid`,output});
            const file=path.join(output,'store.env');configureDatabase(file);
            const profile=loadProfile(file);
            const checked=spawnSync(process.execPath,['scripts/run-company-store.cjs',file,'check'],{cwd:root,encoding:'utf8'});
            assert.equal(checked.status,0);assert.doesNotMatch(checked.stdout+checked.stderr,/JWT_SECRET|postgresql:|CHANGE_ME/);
            return {file,...profile};
        });
        for (const key of ['STORE_INSTANCE_ID','DATABASE_URL','UPLOAD_DIR'])assert.notEqual(profiles[0].vars[key],profiles[1].vars[key],key);
        const keys=profiles.flatMap(p=>['JWT_SECRET','JWT_REFRESH_SECRET','DESKCOMM_ENCRYPTION_KEY'].map(k=>p.vars[k]));
        assert.equal(new Set(keys).size,6);
        for (const p of profiles) {
            assert.equal(p.vars.CRM_COMPANY_ID,undefined);assert.equal(p.vars.SITE_URL,p.vars.CORS_ORIGIN);
            assert.equal(fs.existsSync(path.join(path.dirname(p.file),'crm-registration.json')),false);
        }
        fs.writeFileSync(profiles[0].file,fs.readFileSync(profiles[0].file,'utf8').replace(/^SITE_URL=.*$/m,'SITE_URL='+JSON.stringify(profiles[1].vars.SITE_URL)));
        assert.throws(()=>loadProfile(profiles[0].file));assert.doesNotThrow(()=>loadProfile(profiles[1].file));
    } finally {fs.rmSync(dir,{recursive:true,force:true});}
});
test('Changing both domain settings preserves the existing store identity, database, keys and images path', () => fixture(({file}) => {
    const before = loadProfile(file).vars;
    fs.writeFileSync(file, fs.readFileSync(file, 'utf8').replaceAll('https://boutique.example', 'https://nouveau-domaine.example'));
    const after = loadProfile(file).vars;
    assert.equal(after.CORS_ORIGIN, 'https://nouveau-domaine.example');
    assert.equal(after.SITE_URL, after.CORS_ORIGIN);
    for (const key of ['STORE_INSTANCE_ID', 'CRM_COMPANY_ID', 'STORE_SETUP_MODE', 'DATABASE_URL', 'UPLOAD_DIR',
        'JWT_SECRET', 'JWT_REFRESH_SECRET', 'DESKCOMM_ENCRYPTION_KEY']) assert.equal(after[key], before[key], key);
}));
test('Distribution contains committed source only, never private profiles, dependencies or Git history', () => fixture(({dir}) => {
    const { execFileSync }=require('node:child_process'), {bundle}=require('../scripts/bundle-company-store.cjs');
    const code=path.join(dir,'distribution'); fs.mkdirSync(code);
    const git=args=>execFileSync('git',args,{cwd:code,stdio:'pipe'});
    git(['init']); git(['config','user.email','test@example.invalid']); git(['config','user.name','Test']);
    fs.writeFileSync(path.join(code,'package.json'),'{}');
    fs.mkdirSync(path.join(code,'backend')); fs.writeFileSync(path.join(code,'backend/app.js'),'// source');
    fs.mkdirSync(path.join(code,'packages/glob-compat'),{recursive:true});fs.writeFileSync(path.join(code,'packages/glob-compat/package.json'),'{}');
    fs.mkdirSync(path.join(code,'docs'));fs.writeFileSync(path.join(code,'docs/PROJECT_MEMORY.md'),'private operational history excluded');
    fs.writeFileSync(path.join(code,'docs/STORE_INSTALLATION_KIT.md'),'portable instructions');
    fs.writeFileSync(path.join(code,'docs/ACCESS_SMTP.md'),'portable SMTP setup without merchant credentials');
    fs.writeFileSync(path.join(code,'docs/MERCHANT_DOMAIN.md'),'portable domain checks without private settings');
    fs.writeFileSync(path.join(code,'docs/ACCESS_MAIL_WORKER.md'),'isolated mail setup without a merchant profile');
    fs.writeFileSync(path.join(code,'.gitignore'),'*.env\nnode_modules/\n');
    git(['add','.']); git(['commit','-m','fixture']);
    fs.writeFileSync(path.join(code,'private.env'),'SECRET=never-export');
    fs.mkdirSync(path.join(code,'node_modules')); fs.writeFileSync(path.join(code,'node_modules/private.js'),'never-export');
    const output=path.join(dir,'shop.tar.gz'); const result=bundle(output,code);
    assert.match(result.revision,/^[a-f0-9]{40}$/);
    const listing=execFileSync('tar',['-tzf',output],{encoding:'utf8'});
    assert.match(listing,/boutique\/backend\/app.js/); assert.match(listing,/packages\/glob-compat\/package.json/);
    assert.match(listing,/docs\/STORE_INSTALLATION_KIT.md/);assert.doesNotMatch(listing,/PROJECT_MEMORY/);
    assert.match(listing,/docs\/ACCESS_SMTP.md/);
    assert.match(listing,/docs\/MERCHANT_DOMAIN.md/);
    assert.match(listing,/docs\/ACCESS_MAIL_WORKER.md/);
    assert.doesNotMatch(listing,/private|node_modules|\.git\//);
    assert.throws(()=>bundle(output,code));
    fs.appendFileSync(path.join(code,'package.json'),'\n'); assert.throws(()=>bundle(path.join(dir,'dirty.tar.gz'),code));
    git(['add','package.json']);git(['commit','-m','fixture update']);
    fs.writeFileSync(path.join(code,'worker.env'),'PRIVATE_FIXTURE=not-a-real-credential');
    git(['add','-f','worker.env']);git(['commit','-m','private fixture must never distribute']);
    assert.throws(()=>bundle(path.join(dir,'with-worker-profile.tar.gz'),code), /privé/);
}));
