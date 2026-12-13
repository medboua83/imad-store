import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync, fork, type ChildProcess } from 'node:child_process';
import { PrismaClient } from '@prisma/client';
import request from 'supertest';
import { productColorKey } from '@imad-store/shared';
const { databaseUrl, createDatabase, dropDatabase } = require('../scripts/test-postgres.cjs');
const { createProfile } = require('../scripts/create-company-store.cjs');
const { loadProfile } = require('../scripts/run-company-store.cjs');

// A real, separate PostgreSQL login catches grants missing from fresh installers.
// Never load a merchant profile: the helper accepts only the disposable local test host.
const suffix = randomBytes(8).toString('hex'), db = 'imad_ci_' + suffix, role = 'imad_delivery_' + suffix;
const mailRole = 'imad_mail_' + suffix;
let mailRoleCreated = false;
const ownerUrl = new URL(databaseUrl(db)); ownerUrl.pathname = '/postgres';
const supervisor = new PrismaClient({ datasources: { db: { url: ownerUrl.toString() } } });
const pwd = 'Fictitious-installation-password-2026', staffPwd = 'Fictitious-cashier-password-2026';
const origin = 'https://atelier.example.invalid';
const mode = { Origin: origin, 'X-Imad-Admin-Session': 'cookie' };
const json = (value: unknown) => JSON.stringify(value, (_, v) => typeof v === 'bigint' ? v.toString() : v);
let directory: string | undefined, created = false, roleCreated = false, p: any, app: any, owner: any, product: any, order: any;
let connection: { headers: Record<string, string>; cookies: string[] };
let externalCalls = 0;
const originalFetch = globalThis.fetch;
const cookies = (r: any): string[] => r.headers['set-cookie'].map((s: string) => s.split(';')[0]);
const privateRequest = (method: 'get' | 'post' | 'put' | 'patch', path: string, session = connection) =>
    request(app)[method](path).set(session.headers).set('Cookie', session.cookies);
async function login(email = 'owner@example.invalid', password = pwd, code?: string) {
    const r = await request(app).post('/api/auth/login').set(mode).send({ email, password, ...(code ? { code } : {}) }).expect(200);
    assert.equal(r.body.data.mode, 'cookie');
    assert.deepEqual(Object.keys(r.body.data).sort(), ['identity', 'mode']);
    assert(r.headers['set-cookie'].every((s: string) => s.startsWith('__Host-imad_admin_') && s.includes('Secure') && s.includes('HttpOnly') && s.includes('SameSite=Strict')));
    return { headers: { ...mode, 'X-Imad-Admin-Identity': r.body.data.identity.id + ':' + r.body.data.identity.authVersion }, cookies: cookies(r) };
}
const stock = async (id: string) => (await p.productVariant.findUniqueOrThrow({ where: { id } })).stock;
const commerce = async () => json({ orders: await p.order.findMany({ orderBy: { id: 'asc' } }), variants: await p.productVariant.findMany({ orderBy: { id: 'asc' } }),
    shipments: await p.olivraisonShipment.findMany(), outbox: await p.deskcommOutbox.findMany(), sales: await p.posSale.findMany(), adjustments: await p.posAdjustment.findMany(), closing: await p.posCashClosing.findMany() });

before(async () => {
    await createDatabase(db); created = true;
    const secret = randomBytes(24).toString('hex');
    await supervisor.$executeRawUnsafe(`CREATE ROLE "${role}" LOGIN PASSWORD '${secret}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS`); roleCreated = true;
    const migration = new URL(databaseUrl(db));
    const grants = spawnSync('psql', ['-Xq', '--dbname=' + db, '-v', 'app_role=' + role, '-f', 'scripts/runtime-permissions.sql'], {
        env: { ...process.env, PGHOST: migration.hostname, PGPORT: migration.port || '5432', PGUSER: decodeURIComponent(migration.username), PGPASSWORD: decodeURIComponent(migration.password) }, encoding: 'utf8',
    });
    assert.equal(grants.status, 0, 'Fresh runtime permissions must apply to the empty disposable database');
    directory = await mkdtemp(join(tmpdir(), 'imad-delivery-'));
    const privateDir = join(directory, 'profile');
    createProfile({ name: 'Atelier Démonstration', origin, output: privateDir });
    const file = join(privateDir, 'store.env'), url = new URL(databaseUrl(db)); url.username = role; url.password = secret;
    await writeFile(file, (await readFile(file, 'utf8')).replace(/^DATABASE_URL=.*$/m, 'DATABASE_URL=' + JSON.stringify(url.toString())), { mode: 0o600 });
    const profile = loadProfile(file);
    Object.assign(process.env, profile.vars, { IMAD_AUTH_MAIL_WORKER_DISABLED: 'true', INTEGRATION_TEST_MODE: 'true' });
    delete process.env.CRM_COMPANY_ID;
    const bootstrap = spawnSync(process.execPath, ['scripts/run-company-store.cjs', file, 'admin'], {
        env: { ...profile.env, BOOTSTRAP_ADMIN_EMAIL: 'owner@example.invalid', BOOTSTRAP_ADMIN_PASSWORD: pwd }, encoding: 'utf8',
    });
    assert.equal(bootstrap.status, 0, 'Bootstrap must work with the application role, not the migration owner');
    assert.doesNotMatch(bootstrap.stdout + bootstrap.stderr, new RegExp(secret + '|' + pwd));
    globalThis.fetch = (async () => { externalCalls++; throw new Error('External services forbidden in delivery acceptance'); }) as typeof fetch;
    ({ prisma: p } = await import('../backend/src/lib/prisma')); ({ app } = await import('../backend/src/app'));
    owner = await p.user.findUniqueOrThrow({ where: { email: 'owner@example.invalid' } }); connection = await login();
});
after(async () => {
    globalThis.fetch = originalFetch;
    try { await p?.$disconnect(); }
    finally {
        try { if (created) await dropDatabase(db); }
        finally {
            try {
                if (mailRoleCreated) await supervisor.$executeRawUnsafe(`DROP ROLE "${mailRole}"`);
                if (roleCreated) await supervisor.$executeRawUnsafe(`DROP ROLE "${role}"`);
            }
            finally { await supervisor.$disconnect(); if (directory) await rm(directory, { recursive: true, force: true }); }
        }
    }
    assert.equal(externalCalls, 0);
});

test('Fresh application role serves public health and private readiness without inherited merchant data or a CRM', async () => {
    assert.equal((await p.$queryRaw`SELECT current_user AS role`)[0].role, role);
    await request(app).get('/health').expect(200);
    const operational = (await request(app).get('/api/operations/health').expect(200)).body;
    assert.equal(operational.hasFailedSends, false); assert.equal(operational.backupFresh, false);
    const ready = (await privateRequest('get', '/api/settings/readiness').expect(200)).body.data;
    assert.equal(ready.installationMode, 'standalone'); assert.equal(ready.emailDeliveryVerified, false);
    assert.equal(ready.checks.find((c:any)=>c.id==='catalogue').ready,false);
    assert.equal(ready.checks.find((c:any)=>c.id==='stock').ready,false);
    const settings = (await request(app).get('/api/settings').expect(200)).body.data;
    assert.equal(settings.branding.name, 'Atelier Démonstration'); assert.equal(settings.metaPixelEnabled, false); assert.equal(settings.metaPixelId, null);
    for (const key of ['whatsappPhone', 'whatsappUrl', 'instagramUrl', 'facebookUrl', 'tiktokUrl']) assert.equal(settings[key], '');
    for (const model of ['product', 'category', 'order', 'posSale', 'olivraisonShipment', 'deskcommConnection', 'deskcommOutbox', 'gmailConfig', 'carrierIncidentClosure', 'mediaBuyerConnection', 'metaAd', 'metaDailySpend', 'metaSyncDay']) assert.equal(await p[model].count(), 0, model);
    const media = (await privateRequest('get', '/api/media-buyer/connection').expect(200)).body.data;
    assert.equal(media.connected, false); assert.equal(media.targetCents, null);
    await privateRequest('put', '/api/media-buyer/target').send({ revision: 0, targetCents: 5000 }).expect(200);
    const today = media.today;
    const report = (await privateRequest('get', '/api/media-buyer/report?from=' + today + '&to=' + today).expect(200)).body.data;
    assert.equal(report.totals.attributed, 0); assert.equal(report.totals.spend, null); assert.equal(report.collectedRevenue, null);
    await privateRequest('put', '/api/integrations/deskcomm').send({ enabled: true }).expect(409);
});

test('A fresh merchant can save an unreviewed draft without a campaign photo, while publication and image guards remain enforced', async () => {
    const original = (await privateRequest('get', '/api/content/admin').expect(200)).body.data;
    assert.equal(original.draft.heroImage, '');
    const before = await commerce();
    const draft = { ...original.draft, businessAddress: 'Adresse fictive de recette', deliveryText: 'Scénario fictif à relire', returnsText: 'Retour fictif à relire', privacyText: 'Données fictives seulement', policiesVerified: false };
    await privateRequest('post', '/api/content/draft').send({ expectedRevision: original.revision, content: draft }).expect(200);
    const saved = (await privateRequest('get', '/api/content/admin').expect(200)).body.data;
    assert.equal(saved.revision, original.revision + 1);
    assert.deepEqual(saved.draft, draft);
    assert.deepEqual(saved.published, original.published);
    assert.deepEqual((await request(app).get('/api/content').expect(200)).body.data, original.published);
    await privateRequest('post', '/api/content/publish').send({ expectedRevision: saved.revision }).expect(400);
    assert.equal((await privateRequest('get', '/api/settings/readiness').expect(200)).body.data.checks.find((c:any) => c.id === 'policies').ready, false);
    for (const heroImage of ['javascript:alert(1)', '//external.invalid/photo.webp', '/uploads/../private.webp', 'https://external.invalid/photo.webp']) {
        await privateRequest('post', '/api/content/draft').send({ expectedRevision: saved.revision, content: { ...draft, heroImage } }).expect(400);
    }
    await privateRequest('post', '/api/content/draft').send({ expectedRevision: saved.revision, content: { ...draft, banners: [{ title: 'Fixture', href: '/shop', image: '' }] } }).expect(400);
    assert.deepEqual((await privateRequest('get', '/api/content/admin').expect(200)).body.data, saved);
    assert.equal(await commerce(), before);
});

test('A campaign-free welcome page can be published and rolled back without supplying inherited artwork', async () => {
    const original = (await privateRequest('get', '/api/content/admin').expect(200)).body.data;
    const content = { ...original.published, heroImage: '', heroTitle: 'Bienvenue dans notre boutique' };
    const before = await commerce();
    await privateRequest('post', '/api/content/draft').send({ expectedRevision: original.revision, content }).expect(200);
    await privateRequest('post', '/api/content/publish').send({ expectedRevision: original.revision + 1 }).expect(200);
    const published = (await request(app).get('/api/content').expect(200)).body.data;
    assert.equal(published.heroImage, ''); assert.equal(published.heroTitle, content.heroTitle);
    await privateRequest('post', '/api/content/rollback').send({ expectedRevision: original.revision + 2 }).expect(200);
    assert.deepEqual((await request(app).get('/api/content').expect(200)).body.data, original.published);
    assert.equal(await commerce(), before);
});

test('Runtime grants cover migrated application tables and keep migrations, schema and immutable ledgers protected', async () => {
    const tables = await p.$queryRaw`SELECT tablename,has_table_privilege(current_user,quote_ident(schemaname)||'.'||quote_ident(tablename),'SELECT') AS readable,has_table_privilege(current_user,quote_ident(schemaname)||'.'||quote_ident(tablename),'TRUNCATE') AS truncatable FROM pg_tables WHERE schemaname='public'`;
    assert(tables.length >= 30);
    for (const table of tables) { assert.equal(table.readable, table.tablename !== '_prisma_migrations', table.tablename); assert.equal(table.truncatable, false, table.tablename); }
    for (const table of ['order_followups', 'live_presentations', 'carrier_incident_closures', 'pos_sales', 'pos_sale_items', 'pos_adjustments', 'pos_adjustment_items', 'pos_cash_closings', 'pos_cash_sessions']) {
        const [privilege] = await p.$queryRawUnsafe(`SELECT has_table_privilege(current_user,'${table}','INSERT') AS append,has_table_privilege(current_user,'${table}','UPDATE') AS edit,has_table_privilege(current_user,'${table}','DELETE') AS remove`);
        assert.deepEqual(privilege, { append: true, edit: false, remove: false });
    }
    await assert.rejects(p.$executeRawUnsafe('CREATE TABLE public.forbidden_delivery_table (id int)'));
    await assert.rejects(p.$executeRawUnsafe('DELETE FROM carrier_incident_closures'));
    const migration = new URL(databaseUrl(db));
    const upgrade = (target: string, script = 'scripts/live-shopping-permissions.sql') => spawnSync('psql', ['-Xq', '--dbname=' + db, '-v', 'app_role=' + target, '-f', script], {
        env: { ...process.env, PGHOST: migration.hostname, PGPORT: migration.port || '5432', PGUSER: decodeURIComponent(migration.username), PGPASSWORD: decodeURIComponent(migration.password) }, encoding: 'utf8',
    });
    const beforeUpgrade = await commerce();
    assert.equal(upgrade(role).status, 0); assert.equal(upgrade(role).status, 0);
    assert.notEqual(upgrade(decodeURIComponent(migration.username)).status, 0, 'Migration owner must not become a web role');
    const followupScript = 'scripts/order-followups-permissions.sql';
    assert.equal(upgrade(role, followupScript).status, 0);
    assert.equal(upgrade(role, followupScript).status, 0);
    assert.notEqual(upgrade(decodeURIComponent(migration.username), followupScript).status, 0);
    assert.deepEqual(await p.$queryRaw`SELECT has_table_privilege(current_user,'order_followups','SELECT') AS readable,has_table_privilege(current_user,'order_followups','INSERT') AS append,has_table_privilege(current_user,'order_followups','UPDATE,DELETE,TRUNCATE') AS mutable`, [{ readable: true, append: true, mutable: false }]);
    assert.equal(await commerce(), beforeUpgrade);
});

test('Fresh runtime can prepare and finish a live, without mutable presentation history or commercial movement', async () => {
    const baseline = await commerce();
    const category = await p.category.create({ data: { slug: 'live-runtime-fixture', nameFr: 'Live fixture', nameAr: 'تجربة', nameEn: 'Fixture' } });
    const item = await p.product.create({ data: { slug: 'runtime-live-only', nameFr: 'Live fictif', nameAr: 'تجربة', nameEn: 'Fixture', descriptionFr: '', descriptionAr: '', descriptionEn: '', price: 30,
        images: ['/images/cat-abayas.png'], status: 'ACTIVE', categoryId: category.id } });
    const saved = (await privateRequest('post', '/api/live/sessions').send({ title: 'Runtime live fixture', productIds: [item.id] }).expect(201)).body.data;
    const started = (await privateRequest('post', `/api/live/sessions/${saved.id}/action`).send({ action: 'START', expectedRevision: 0 }).expect(200)).body.data;
    assert.equal((await request(app).get('/api/live/active').expect(200)).body.data.product.id, item.id);
    await assert.rejects(p.$executeRawUnsafe('UPDATE live_presentations SET revision=revision WHERE false'));
    await assert.rejects(p.$executeRawUnsafe('DELETE FROM live_presentations WHERE false'));
    await privateRequest('post', `/api/live/sessions/${saved.id}/action`).send({ action: 'END', expectedRevision: started.revision }).expect(200);
    assert.equal(await commerce(), baseline);
});

test('An independently bootstrapped owner publishes photo/color variants and a repeated order cancels without changing payment', async () => {
    const category = await p.category.create({ data: { slug: 'demonstration', nameFr: 'Démonstration', nameAr: 'تجربة', nameEn: 'Demo' } });
    const variants = [{ color: '#000000', colorNameFr: 'Noir', colorNameAr: 'أسود', colorNameEn: 'Black', stock: 5, size: 'M', sku: 'DEMO-NOIR-M' },
        { color: '#d0b890', colorNameFr: 'Beige', colorNameAr: 'بيج', colorNameEn: 'Beige', stock: 5, size: 'M', sku: 'DEMO-BEIGE-M' }];
    const images = ['/images/cat-abayas.png', '/images/cat-coats.png'];
    product = (await privateRequest('post', '/api/products').send({ slug: 'article-fictif', nameFr: 'Article fictif', nameAr: 'منتج تجريبي', nameEn: 'Fictitious item', descriptionFr: '', descriptionAr: '', descriptionEn: '', price: 100, categoryId: category.id, status: 'ACTIVE', images, variants,
        colorPhotos: variants.map((v, i) => ({ colorKey: productColorKey(v), image: images[i] })) }).expect(201)).body.data;
    const published = (await request(app).get('/api/products/article-fictif').expect(200)).body.data;
    assert.deepEqual(published.colorPhotos, variants.map((v, i) => ({ colorKey: productColorKey(v), image: images[i] })));
    const key = randomUUID(), body = { confirmationMode: 'SITE', paymentMethod: 'COD', customer: { fullName: 'Client fictif', phone: '+212600000099', street: 'Adresse fictive', city: 'Casablanca', region: 'Casablanca' },
        items: [{ productId: product.id, variantId: product.variants[0].id, quantity: 2, price: 0.01 }] };
    const submit = () => request(app).post('/api/orders').set('Idempotency-Key', key).send(body);
    order = (await submit().expect(201)).body.data; assert.equal((await submit().expect(200)).body.data.id, order.id);
    assert.equal(await p.order.count(), 1); assert.equal(await stock(product.variants[0].id), 3);
    const before = await p.order.findUniqueOrThrow({ where: { id: order.id } });
    assert.equal(before.totalAmount - before.shippingCost, 200); assert.equal(before.paymentStatus, 'PENDING');
    await privateRequest('patch', '/api/orders/' + order.id + '/status').send({ status: 'CANCELLED' }).expect(200);
    const after = await p.order.findUniqueOrThrow({ where: { id: order.id } });
    assert.equal(after.paymentStatus, before.paymentStatus); assert.equal(after.totalAmount, before.totalAmount);
    assert.equal(await stock(product.variants[0].id), 5); assert.equal(await p.deskcommOutbox.count(), 0); assert.equal(await p.olivraisonShipment.count(), 0);
});

test('Real runtime permissions support a deduplicated sale, exchange, non-resellable refund and immutable cash closing', async () => {
    const sid = (await privateRequest('post', '/api/pos/cash-sessions/open').set('Idempotency-Key', 'open_' + randomUUID()).send({ openingCents: 10000 }).expect(201)).body.data.id;
    const items = [{ variantId: product.variants[0].id, quantity: 1 }];
    const quote = (await privateRequest('post', '/api/pos/quote').send({ items }).expect(200)).body.data;
    const key = randomUUID(), body = { items, quoteHash: quote.quoteHash, paymentMethod: 'CASH', receivedCents: 20000, cashSessionId: sid };
    const submit = () => privateRequest('post', '/api/pos/sales').set('Idempotency-Key', key).send(body);
    const receipt = (await submit().expect(201)).body.data;
    assert.equal((await submit().expect(200)).body.data.id, receipt.id); assert.equal(await p.posSale.count(), 1);
    assert.equal(await stock(product.variants[0].id), 4);
    async function adjust(sourceKind: string, sourceId: string, itemId: string, restock: boolean, replacements: unknown[]) {
        const data = { sourceKind, sourceId, returns: [{ itemId, quantity: 1, restock }], replacements };
        const q = (await privateRequest('post', '/api/pos/returns/quote').send(data).expect(200)).body.data;
        const key = randomUUID(), b = { ...data, quoteHash: q.quoteHash, cashSessionId: sid, paymentMethod: q.netCents === 0 ? 'NONE' : 'CASH', receivedCents: Math.max(0, q.netCents), note: 'Recette fictive isolée' };
        const post = () => privateRequest('post', '/api/pos/returns').set('Idempotency-Key', key).send(b);
        const r = (await post().expect(201)).body.data; assert.equal((await post().expect(200)).body.data.id, r.id); return r;
    }
    const exchange = await adjust('SALE', receipt.id, receipt.items[0].id, true, [{ variantId: product.variants[1].id, quantity: 1 }]);
    assert.equal(exchange.netCents, 0); assert.equal(await stock(product.variants[0].id), 5); assert.equal(await stock(product.variants[1].id), 4);
    const refund = await adjust('EXCHANGE', exchange.id, exchange.items.find((i: any) => i.kind === 'REPLACEMENT').id, false, []);
    assert.equal(refund.netCents, -10000); assert.equal(await stock(product.variants[1].id), 4);
    const active = (await privateRequest('get', '/api/pos/cash-sessions/context').expect(200)).body.data.active;
    assert.equal(active.expectedCents, 10000);
    const closeKey = 'close_' + randomUUID(), closeBody = { sessionId: sid, balanceHash: active.balanceHash, countedCents: 10000, note: '' };
    const close = () => privateRequest('post', '/api/pos/cash-sessions/close').set('Idempotency-Key', closeKey).send(closeBody);
    await close().expect(201); await close().expect(200); assert.equal(await p.posCashClosing.count(), 1);
    assert.equal((await p.order.findUniqueOrThrow({ where: { id: order.id } })).paymentStatus, 'PENDING');
});

test('Fresh audit-table permissions allow an incident closure once, preserve commerce and forbid historical edits', async () => {
    const shipment = await p.olivraisonShipment.create({ data: { id: order.id, state: 'ATTENTION', trackingId: 'FICTITIOUS-DELIVERY-ONLY', carrierStatus: 'RETURNED', lastError: 'Contrôle fictif de retour' } });
    const { carrierIncidentFingerprint } = await import('../backend/src/lib/carrier-incident-closure');
    const baseline = await commerce(), body = { fingerprint: carrierIncidentFingerprint(shipment), reason: 'Recette sur une boutique fictive, sans validation de retour physique.' };
    const close = () => privateRequest('post', '/api/orders/' + order.id + '/carrier-incident-close').send(body);
    const a = await close().expect(200), b = await close().expect(200);
    assert.equal(a.body.data.created, true); assert.equal(b.body.data.created, false); assert.equal(await p.carrierIncidentClosure.count(), 1);
    assert.equal(await commerce(), baseline);
    await privateRequest('get', '/api/orders/' + order.id + '/carrier-incident-history').expect(200);
    assert.equal((await request(app).get('/api/operations/health').expect(200)).body.hasFailedSends, false);
    await assert.rejects(p.carrierIncidentClosure.updateMany({ data: { reason: 'Modification interdite du motif historique.' } }));
    assert.equal(await p.carrierIncidentClosure.count(), 1);
});

test('Invitation, password reset and MFA recovery run under the runtime role with a simulated mailbox and minimum staff access', async () => {
    const baseline = await commerce();
    await privateRequest('put', '/api/team/gmail').send({ enabled: true, gmailUser: 'smtp@example.invalid', port: 465, appPassword: 'abcdefghijklmnop', revision: 0, currentPassword: pwd }).expect(200);
    const invited = (await privateRequest('post', '/api/team').send({ email: 'reader@example.invalid', firstName: 'Fictif', lastName: 'Lecteur', role: 'STAFF', permissions: ['orders.read'], currentPassword: pwd }).expect(201)).body.data;
    const { processAccessMail } = await import('../backend/src/lib/password-reset');
    const delivered: { address: string; token: string; kind: string }[] = [];
    const simulatedMailbox = async (address: string, token: string, kind: string) => { assert.equal(address, 'reader@example.invalid'); delivered.push({ address, token, kind }); };
    await Promise.all([processAccessMail(simulatedMailbox), processAccessMail(simulatedMailbox)]);
    assert.equal(delivered.length, 1); assert.equal(delivered[0].kind, 'INVITE');
    const reset = (token: string, password: string) => request(app).post('/api/auth/reset-password').send({ token, password });
    await reset(delivered[0].token, staffPwd).expect(200); await reset(delivered[0].token, staffPwd).expect(400);
    const staff = await login('reader@example.invalid', staffPwd);
    await privateRequest('get', '/api/orders', staff).expect(200);
    for (const path of ['/api/team', '/api/settings/readiness', '/api/pos/context']) await privateRequest('get', path, staff).expect(403);
    const setup = (await privateRequest('post', '/api/auth/mfa/setup', staff).send({ currentPassword: staffPwd }).expect(200)).body.data;
    const { mfaTotp } = await import('../backend/src/lib/admin-mfa');
    await privateRequest('post', '/api/auth/mfa/confirm', staff).send({ currentPassword: staffPwd, setupId: setup.setupId, recoverySaved: true, code: mfaTotp(setup.secret).generate() }).expect(200);
    await privateRequest('get', '/api/orders', staff).expect(401);
    await request(app).post('/api/auth/forgot-password').send({ email: 'reader@example.invalid' }).expect(202);
    await processAccessMail(simulatedMailbox); assert.equal(delivered.length, 2); assert.equal(delivered[1].kind, 'RESET');
    const changed = 'Fictitious-recovered-password-2026'; await reset(delivered[1].token, changed).expect(200); await reset(delivered[1].token, changed).expect(400);
    assert((await p.adminMfa.findUniqueOrThrow({ where: { userId: invited.id } })).enabledAt);
    const after = await login('reader@example.invalid', changed, setup.recoveryCodes[0]);
    await privateRequest('get', '/api/orders', after).expect(200);
    await request(app).post('/api/auth/mfa/recover').set(mode).send({ email: 'reader@example.invalid', password: changed, code: setup.recoveryCodes[1] }).expect(200);
    await privateRequest('get', '/api/orders', after).expect(401);
    assert.equal((await p.adminMfa.findUniqueOrThrow({ where: { userId: invited.id } })).enabledAt, null);
    assert.equal(await commerce(), baseline); assert.equal(externalCalls, 0);
    assert.equal((await privateRequest('get', '/api/settings/readiness').expect(200)).body.data.emailDeliveryVerified, false);
});

test('A second empty merchant delivers its first order once, preserves payment and stock, and cannot share data or sessions', async () => {
    const secondSuffix = randomBytes(8).toString('hex'), secondDb = 'imad_ci_' + secondSuffix;
    const secondRole = 'imad_delivery_' + secondSuffix, secret = randomBytes(24).toString('hex');
    const secondOrigin = 'https://second.example.invalid', baseline = await commerce();
    let madeDatabase = false, madeRole = false, folder: string | undefined, child: ChildProcess | undefined, second: PrismaClient | undefined;
    let blockedExternalCalls: number | undefined, shutdownError: unknown;
    try {
        await createDatabase(secondDb); madeDatabase = true;
        await supervisor.$executeRawUnsafe(`CREATE ROLE "${secondRole}" LOGIN PASSWORD '${secret}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS`); madeRole = true;
        const migration = new URL(databaseUrl(secondDb));
        const grants = spawnSync('psql', ['-Xq', '--dbname=' + secondDb, '-v', 'app_role=' + secondRole, '-f', 'scripts/runtime-permissions.sql'], {
            env: { ...process.env, PGHOST: migration.hostname, PGPORT: migration.port || '5432', PGUSER: decodeURIComponent(migration.username), PGPASSWORD: decodeURIComponent(migration.password) }, encoding: 'utf8',
        });
        assert.equal(grants.status, 0);
        folder = await mkdtemp(join(tmpdir(), 'imad-second-merchant-'));
        const privateDir = join(folder, 'profile');
        createProfile({ name: 'Seconde Boutique Fictive', origin: secondOrigin, output: privateDir });
        const file = join(privateDir, 'store.env'), url = new URL(databaseUrl(secondDb)); url.username = secondRole; url.password = secret;
        await writeFile(file, (await readFile(file, 'utf8')).replace(/^DATABASE_URL=.*$/m, 'DATABASE_URL=' + JSON.stringify(url.toString())), { mode: 0o600 });
        const profile = loadProfile(file);
        for (const key of ['STORE_INSTANCE_ID', 'JWT_SECRET', 'JWT_REFRESH_SECRET', 'DESKCOMM_ENCRYPTION_KEY', 'UPLOAD_DIR'])
            assert.notEqual(profile.vars[key], process.env[key], 'Independent ' + key);
        const bootstrap = spawnSync(process.execPath, ['scripts/run-company-store.cjs', file, 'admin'], {
            env: { ...profile.env, BOOTSTRAP_ADMIN_EMAIL: 'owner-b@example.invalid', BOOTSTRAP_ADMIN_PASSWORD: pwd }, encoding: 'utf8',
        });
        assert.equal(bootstrap.status, 0);
        assert.doesNotMatch(bootstrap.stdout + bootstrap.stderr, new RegExp(secret + '|' + pwd));
        second = new PrismaClient({ datasources: { db: { url: url.toString() } } });
        for (const model of ['product', 'category', 'order', 'olivraisonShipment', 'deskcommOutbox', 'gmailConfig', 'metaDailySpend'])
            assert.equal(await (second as any)[model].count(), 0, 'Empty second merchant: ' + model);
        const foreignUrl = new URL(process.env.DATABASE_URL!); foreignUrl.pathname = '/' + secondDb;
        const foreign = new PrismaClient({ datasources: { db: { url: foreignUrl.toString() } } });
        try { await assert.rejects(foreign.$queryRawUnsafe('SELECT count(*) FROM orders'), /permission denied|42501/); }
        finally { await foreign.$disconnect(); }
        child = fork(join(process.cwd(), 'tests/fixtures/merchant-delivery-process.ts'), [], {
            execArgv: ['--import', 'tsx'], stdio: ['ignore', 'ignore', 'ignore', 'ipc'],
            env: { ...profile.env, NODE_ENV: 'test', TEST_DATABASE_NAME: secondDb, INTEGRATION_TEST_MODE: 'true', IMAD_AUTH_MAIL_WORKER_DISABLED: 'true' },
        });
        child.on('message', (message: any) => { if (typeof message.externalCalls === 'number') blockedExternalCalls = message.externalCalls; });
        const port = await new Promise<number>((resolve, reject) => {
            const timer = setTimeout(() => reject(Error('Second merchant startup timed out')), 90000);
            child!.once('message', (message: any) => {
                clearTimeout(timer);
                Number.isInteger(message.port) ? resolve(message.port) : reject(Error('Second merchant startup refused'));
            });
            child!.once('exit', () => { clearTimeout(timer); reject(Error('Second merchant exited before startup')); });
        });
        // Only the captured native fetch may reach this verified local child; app fetch is denied.
        async function call(method: string, path: string, body?: unknown, session?: typeof connection, idempotency?: string) {
            assert(path.startsWith('/api/'));
            const response = await originalFetch(`http://127.0.0.1:${port}${path}`, {
                method, signal: AbortSignal.timeout(10000), headers: { 'Content-Type': 'application/json', Origin: secondOrigin, 'X-Imad-Admin-Session': 'cookie',
                    ...(session ? { ...session.headers, Cookie: session.cookies.join('; ') } : {}),
                    ...(idempotency ? { 'Idempotency-Key': idempotency } : {}) },
                ...(body === undefined ? {} : { body: JSON.stringify(body) }),
            });
            return { response, body: await response.json() as any };
        }
        const signedIn = await call('POST', '/api/auth/login', { email: 'owner-b@example.invalid', password: pwd });
        assert.equal(signedIn.response.status, 200);
        const identity = signedIn.body.data.identity;
        const session = { headers: { Origin: secondOrigin, 'X-Imad-Admin-Session': 'cookie', 'X-Imad-Admin-Identity': identity.id + ':' + identity.authVersion },
            cookies: signedIn.response.headers.getSetCookie().map(s => s.split(';')[0]) };
        assert([401, 403].includes((await call('GET', '/api/orders', undefined, { ...connection, headers: { ...connection.headers, Origin: secondOrigin } })).response.status));
        const crossed = await privateRequest('get', '/api/orders', { ...session, headers: { ...session.headers, Origin: origin } });
        assert([401, 403].includes(crossed.status));
        assert.equal((await call('GET', '/api/products/article-fictif')).response.status, 404);
        assert.equal((await call('GET', '/api/orders/' + order.id)).response.status, 404);
        const settings = (await call('GET', '/api/settings')).body.data;
        assert.equal(settings.branding.name, 'Seconde Boutique Fictive'); assert.equal(settings.metaPixelEnabled, false);
        const category = await call('POST', '/api/categories', { slug: 'collection-fictive', nameFr: 'Collection fictive', nameAr: 'تجربة', nameEn: 'Fictitious collection' }, session);
        assert.equal(category.response.status, 201);
        const created = await call('POST', '/api/products', { slug: 'premiere-vente-fictive', nameFr: 'Première vente fictive', nameAr: 'منتج تجريبي', nameEn: 'Fictitious first sale',
            descriptionFr: '', descriptionAr: '', descriptionEn: '', price: 100, categoryId: category.body.data.id, status: 'ACTIVE', images: ['/images/cat-abayas.png'],
            variants: [{ color: '#000000', colorNameFr: 'Noir', colorNameAr: 'أسود', colorNameEn: 'Black', stock: 5, size: 'M', sku: 'B-NOIR-M' }] }, session);
        assert.equal(created.response.status, 201);
        const item = created.body.data;
        assert.notEqual(item.id, product.id);
        assert.match(item.reference, /^P-\d{6}$/);
        assert.equal((await call('GET', '/api/products/premiere-vente-fictive')).body.data.id, item.id);
        await request(app).get('/api/products/premiere-vente-fictive').expect(404);
        const body = { confirmationMode: 'SITE', paymentMethod: 'COD', customer: { fullName: 'Client fictif B', phone: '+212600000098', street: 'Adresse fictive', city: 'Casablanca', region: 'Casablanca' },
            items: [{ productId: item.id, variantId: item.variants[0].id, quantity: 2, price: 0.01 }] };
        const foreignCheckout = await call('POST', '/api/orders', { ...body, items: [{ productId: product.id, variantId: product.variants[0].id, quantity: 1, price: 100 }] }, undefined, randomUUID());
        assert([400, 404].includes(foreignCheckout.response.status)); assert.equal(await second.order.count(), 0);
        const key = randomUUID(), first = await call('POST', '/api/orders', body, undefined, key);
        assert.equal(first.response.status, 201);
        const id = first.body.data.id;
        const repeat = await call('POST', '/api/orders', body, undefined, key);
        assert.equal(repeat.response.status, 200); assert.equal(repeat.body.data.id, id);
        const before = await second.order.findUniqueOrThrow({ where: { id } });
        assert.equal(before.status, 'CONFIRMED'); assert.equal(before.paymentStatus, 'PENDING');
        assert.equal(Number(before.totalAmount) - Number(before.shippingCost), 200);
        assert.equal((await second.productVariant.findUniqueOrThrow({ where: { id: item.variants[0].id } })).stock, 3);
        // Administrative simulation only: no carrier connection or parcel is created.
        for (const status of ['SHIPPED', 'DELIVERED', 'DELIVERED']) {
            const result = await call('PATCH', '/api/orders/' + id + '/status', { status }, session);
            assert.equal(result.response.status, 200);
            const saved = await second.order.findUniqueOrThrow({ where: { id } });
            assert.equal(saved.status, status); assert.equal(saved.paymentStatus, before.paymentStatus);
            assert.equal(saved.totalAmount, before.totalAmount);
            assert.equal((await second.productVariant.findUniqueOrThrow({ where: { id: item.variants[0].id } })).stock, 3);
        }
        assert.equal((await call('GET', '/api/orders/' + id)).body.data.status, 'DELIVERED');
        await privateRequest('get', '/api/orders/' + id + '/admin-details').expect(404);
        const history = await call('GET', '/api/orders/' + id + '/history', undefined, session);
        assert.equal(history.response.status, 200);
        const transitions = history.body.data.filter((e: any) => e.type === 'status_changed');
        assert.equal(transitions.length, 2);
        assert.deepEqual(transitions.map((e: any) => e.status).sort(), ['DELIVERED', 'SHIPPED']);
        assert(transitions.every((e: any) => e.source === 'admin'));
        assert.equal(await second.order.count(), 1); assert.equal(await second.olivraisonShipment.count(), 0); assert.equal(await second.deskcommOutbox.count(), 0);
        assert.equal(await commerce(), baseline, 'First merchant commerce is unchanged by the second merchant journey');
    } finally {
        if (child && child.exitCode === null) {
            await new Promise<void>((resolve, reject) => {
                const timer = setTimeout(() => { child!.kill('SIGKILL'); reject(Error('Second merchant shutdown timed out')); }, 10000);
                child!.once('exit', (code) => { clearTimeout(timer); code === 0 ? resolve() : reject(Error('Second merchant failed its network guard')); });
                child!.send('stop');
            }).catch((error) => { shutdownError = error; });
        }
        try { await second?.$disconnect(); }
        finally {
            try { if (madeDatabase) await dropDatabase(secondDb); }
            finally {
                try { if (madeRole) await supervisor.$executeRawUnsafe(`DROP ROLE "${secondRole}"`); }
                finally { if (folder) await rm(folder, { recursive: true, force: true }); }
            }
        }
        if (shutdownError) throw shutdownError;
        assert.equal(blockedExternalCalls, 0, 'No outgoing call from the second merchant');
    }
});

test('An isolated mail SQL role automatically drains invitations and resets across processes once, without commerce or password access', async () => {
    const baseline = await commerce(), secret = randomBytes(24).toString('hex');
    const saved = await p.gmailConfig.findUniqueOrThrow({ where: { id: 'gmail' } });
    assert.equal(await p.passwordReset.count({ where: { mailState: 'PENDING', expiresAt: { gt: new Date() } } }), 0);
    await supervisor.$executeRawUnsafe(`CREATE ROLE "${mailRole}" LOGIN PASSWORD '${secret}' NOSUPERUSER NOCREATEDB NOCREATEROLE NOREPLICATION NOBYPASSRLS`); mailRoleCreated = true;
    const migration = new URL(databaseUrl(db));
    const grants = spawnSync('psql', ['-Xq', '--dbname=' + db, '-v', 'mail_role=' + mailRole, '-v', 'store_id=' + process.env.STORE_INSTANCE_ID, '-f', 'scripts/access-mail-permissions.sql'], {
        env: { ...process.env, PGHOST: migration.hostname, PGPORT: migration.port || '5432', PGUSER: decodeURIComponent(migration.username), PGPASSWORD: decodeURIComponent(migration.password) }, encoding: 'utf8',
    });
    assert.equal(grants.status, 0, 'Dedicated mail grants apply only to a fresh mail role and the expected initialized installation');
    const url = new URL(databaseUrl(db)); url.username = mailRole; url.password = secret;
    const mail = new PrismaClient({ datasources: { db: { url: url.toString() } } });
    const env: Record<string,string> = {
        NODE_ENV:'production', IMAD_ACCESS_MAIL_WORKER_ENABLED:'true', IMAD_AUTH_MAIL_WORKER_DISABLED:'true',
        STORE_SETUP_MODE:'standalone', STORE_INSTANCE_ID:process.env.STORE_INSTANCE_ID!,
        DESKCOMM_ENCRYPTION_KEY:process.env.DESKCOMM_ENCRYPTION_KEY!,
        DESKCOMM_OUTBOX_WORKER_ENABLED:'false', DESKCOMM_HOSTED_DELIVERY_ENABLED:'false',
        SITE_URL:origin, IMAD_ACCESS_MAIL_EXPECTED_ORIGIN:origin, DATABASE_URL:url.toString(),
        IMAD_ACCESS_MAIL_DATABASE_ROLE:mailRole, IMAD_ACCESS_MAIL_EXPECTED_SENDER:'fixture@gmail.com',
        IMAD_ACCESS_MAIL_SMTP_IPV4:'8.8.8.8', IMAD_ACCESS_MAIL_SMTP_PORT:'465', IMAD_TEST_MAIL_PROCESS:'true',
    };
    for (const key of ['PATH','HOME','TMPDIR','TMP','TEMP']) if (process.env[key]) env[key] = process.env[key]!;
    const run = (failure = false): Promise<any> => new Promise((resolve, reject) => {
        const child = fork('tests/fixtures/access-mail-process.cjs', [], { env: { ...env, ...(failure ? {IMAD_TEST_MAIL_FAILURE:'true'} : {}) }, execArgv: [], silent: true });
        let stdout = ''; const timer = setTimeout(() => { child.kill('SIGKILL'); reject(Error('Mail acceptance timeout')); }, 30000);
        child.stdout!.on('data', chunk => { stdout += chunk.toString(); });
        child.once('error', error => { clearTimeout(timer); reject(error); });
        child.once('exit', code => { clearTimeout(timer); try { assert.equal(code,0); resolve(JSON.parse(stdout.trim().split('\n').at(-1)!)); } catch { reject(Error('Isolated mail worker refused')); } });
    });
    let fixture: any;
    try {
        for (const table of ['orders','product_variants','pos_sales','olivraison_shipments','deskcomm_outbox','admin_mfa','refresh_tokens'])
            await assert.rejects(mail.$queryRawUnsafe(`SELECT * FROM "${table}" LIMIT 1`), table);
        await assert.rejects(mail.$queryRawUnsafe('SELECT "passwordHash" FROM users LIMIT 1'));
        await assert.rejects(mail.$executeRawUnsafe('UPDATE users SET "isActive"=false WHERE false'));
        await assert.rejects(mail.$executeRawUnsafe('DELETE FROM orders WHERE false'));
        await assert.rejects(mail.$executeRawUnsafe('UPDATE gmail_config SET enabled=false WHERE false'));
        await mail.storeBranding.findUnique({ where: { id:'store' } }); await mail.siteContent.findUnique({ where: { id:'site' } });
        await p.gmailConfig.update({ where: {id:'gmail'}, data:{gmailUser:'fixture@gmail.com'} });
        fixture = await p.user.create({ data:{email:'sender-reader@example.invalid',firstName:'Sender',lastName:'Fixture',role:'STAFF',permissions:['orders.read'],passwordHash:'unusable-fixture-hash',mustSetPassword:true} });
        const { queueAccessMail } = await import('../backend/src/lib/password-reset');
        await p.$transaction((tx:any) => queueAccessMail(tx, fixture, 'INVITE'));
        const invite = await Promise.all([run(),run()]);
        assert.equal(invite.flatMap(x=>x.calls).length,1); assert.equal(invite.flatMap(x=>x.calls)[0].kind,'INVITE');
        assert.equal((await p.passwordReset.findUniqueOrThrow({where:{userId:fixture.id}})).mailState,'SENT');
        assert.equal((await run()).calls.length,0);
        await p.passwordReset.update({where:{userId:fixture.id},data:{requestedAt:new Date(Date.now()-61000)}});
        await request(app).post('/api/auth/forgot-password').send({email:fixture.email}).expect(202);
        const reset = await run(); assert.equal(reset.calls.length,1); assert.equal(reset.calls[0].kind,'RESET');
        assert.notEqual(reset.calls[0].tokenHash, invite.flatMap(x=>x.calls)[0].tokenHash);
        assert.equal((await run()).calls.length,0);
        await p.$transaction((tx:any) => queueAccessMail(tx, fixture));
        const ambiguous = await run(true); assert.equal(ambiguous.calls.length,1); assert.equal(ambiguous.result.failed,1);
        assert.equal((await run()).calls.length,0); // No resend after ambiguous SMTP failure.
        assert.equal((await p.passwordReset.findUniqueOrThrow({where:{userId:fixture.id}})).mailState,'FAILED');
        assert.equal(await commerce(),baseline);
    } finally {
        await mail.$disconnect();
        if (fixture) await p.user.delete({where:{id:fixture.id}});
        await p.gmailConfig.update({where:{id:'gmail'},data:{gmailUser:saved.gmailUser}});
    }
});
