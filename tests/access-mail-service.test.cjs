const { test } = require('node:test');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { validate, drain } = require('../scripts/access-mail-once.cjs');
function profile() { return {
    NODE_ENV:'production', IMAD_ACCESS_MAIL_WORKER_ENABLED:'true', IMAD_AUTH_MAIL_WORKER_DISABLED:'true',
    STORE_SETUP_MODE:'standalone', STORE_INSTANCE_ID:randomUUID(), DESKCOMM_ENCRYPTION_KEY:'ab'.repeat(32),
    DESKCOMM_OUTBOX_WORKER_ENABLED:'false', DESKCOMM_HOSTED_DELIVERY_ENABLED:'false',
    SITE_URL:'https://demo.example.invalid', IMAD_ACCESS_MAIL_EXPECTED_ORIGIN:'https://demo.example.invalid',
    DATABASE_URL:'postgresql://imad_mail_abc:fictitious@127.0.0.1:5540/demo_fixture',
    IMAD_ACCESS_MAIL_DATABASE_ROLE:'imad_mail_abc', IMAD_ACCESS_MAIL_EXPECTED_SENDER:'fixture@gmail.com',
    IMAD_ACCESS_MAIL_SMTP_IPV4:'8.8.8.8', IMAD_ACCESS_MAIL_SMTP_PORT:'465',
}; }
test('The separate sender refuses inherited application secrets, CRM, private SMTP destinations and wrong origins before imports', async () => {
    let loads=0;
    for (const patch of [{JWT_SECRET:'private-value'}, {JWT_REFRESH_SECRET:'private-value'}, {CRM_COMPANY_ID:randomUUID()},
        {NODE_OPTIONS:'--require=foreign'}, {NODE_TLS_REJECT_UNAUTHORIZED:'0'},
        {NODE_ENV:'test'}, {STORE_SETUP_MODE:'crm'}, {IMAD_ACCESS_MAIL_WORKER_ENABLED:'false'},
        {IMAD_AUTH_MAIL_WORKER_DISABLED:'false'}, {IMAD_ACCESS_MAIL_SMTP_IPV4:'127.0.0.1'},
        {IMAD_ACCESS_MAIL_SMTP_IPV4:'192.168.1.1'}, {IMAD_ACCESS_MAIL_SMTP_PORT:'25'},
        {SITE_URL:'https://other.example.invalid'}, {IMAD_ACCESS_MAIL_EXPECTED_SENDER:'fixture@other.example'},
        {DATABASE_URL:'postgresql://imad_mail_abc:fictitious@remote.example/demo_fixture'},
        {DATABASE_URL:'postgresql://application:fictitious@127.0.0.1/demo_fixture'}]) {
        await assert.rejects(drain({...profile(),...patch},()=>{loads++;}));
    }
    assert.equal(loads,0); assert.doesNotThrow(()=>validate(profile()));
});
function runtime(env, override = {}) {
    let drained=0,closed=0;
    const prisma={
        $queryRawUnsafe:async()=>[{database:'demo_fixture',role:'imad_mail_abc',restricted:true}],
        storeInstallation:{findUnique:async()=>({storeId:env.STORE_INSTANCE_ID,companyId:null,initialized:true})},
        gmailConfig:{findUnique:async()=>({enabled:true,passwordCiphertext:'opaque',smtpHost:'smtp.gmail.com',port:465,gmailUser:'fixture@gmail.com'})},
        $disconnect:async()=>{closed++;}, ...override,
    };
    return {load:()=>({prisma,processAccessMail:async()=>{drained++;return {enabled:true,claimed:1,sent:1,failed:0};}}),counts:()=>({drained,closed})};
}
test('Only the expected initialized store, SQL login and saved SMTP identity can drain the queue', async () => {
    const env=profile(), ok=runtime(env);
    assert.equal((await drain(env,ok.load)).sent,1);assert.deepEqual(ok.counts(),{drained:1,closed:1});
    const disabled=runtime(env,{gmailConfig:{findUnique:async()=>({enabled:false})}});
    assert.deepEqual(await drain(env,disabled.load),{enabled:false,claimed:0,sent:0,failed:0});
    assert.deepEqual(disabled.counts(),{drained:0,closed:1});
    for(const override of [{$queryRawUnsafe:async()=>[{database:'foreign',role:'imad_mail_abc',restricted:true}]},
        {$queryRawUnsafe:async()=>[{database:'demo_fixture',role:'other',restricted:true}]},
        {$queryRawUnsafe:async()=>[{database:'demo_fixture',role:'imad_mail_abc',restricted:false}]},
        {storeInstallation:{findUnique:async()=>({storeId:randomUUID(),companyId:null,initialized:true})}},
        {storeInstallation:{findUnique:async()=>null}},
        {gmailConfig:{findUnique:async()=>({enabled:true,passwordCiphertext:'opaque',smtpHost:'other.example',port:465,gmailUser:'fixture@gmail.com'})}}]) {
        const bad=runtime(env,override);await assert.rejects(drain(env,bad.load));assert.deepEqual(bad.counts(),{drained:0,closed:1});
    }
});
