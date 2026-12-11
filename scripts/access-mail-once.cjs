#!/usr/bin/env node
// A single bounded queue drain; no web server, timer, CRM or carrier imports.
const { publicIpv4 } = require('./check-store-domain.cjs');
function validate(env) {
    const origin = new URL(env.SITE_URL), db = new URL(env.DATABASE_URL);
    if (env.NODE_ENV !== 'production' || env.IMAD_ACCESS_MAIL_WORKER_ENABLED !== 'true' ||
        env.IMAD_AUTH_MAIL_WORKER_DISABLED !== 'true' || env.STORE_SETUP_MODE !== 'standalone' ||
        env.CRM_COMPANY_ID || env.JWT_SECRET || env.JWT_REFRESH_SECRET || env.NODE_OPTIONS || env.NODE_TLS_REJECT_UNAUTHORIZED ||
        env.DESKCOMM_OUTBOX_WORKER_ENABLED !== 'false' || env.DESKCOMM_HOSTED_DELIVERY_ENABLED !== 'false' ||
        !/^[a-f0-9]{8}-[a-f0-9]{4}-[1-5][a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(env.STORE_INSTANCE_ID || '') ||
        !/^[a-f0-9]{64}$/i.test(env.DESKCOMM_ENCRYPTION_KEY || '') ||
        origin.protocol !== 'https:' || origin.origin !== env.SITE_URL || origin.username || origin.password ||
        env.SITE_URL !== env.IMAD_ACCESS_MAIL_EXPECTED_ORIGIN ||
        !['postgres:', 'postgresql:'].includes(db.protocol) || db.hostname !== '127.0.0.1' ||
        !db.username || !db.password || !/^\/[a-zA-Z0-9_]+$/.test(db.pathname) ||
        db.username !== env.IMAD_ACCESS_MAIL_DATABASE_ROLE || !/^imad_mail_[a-f0-9]+$/.test(db.username) ||
        !publicIpv4(env.IMAD_ACCESS_MAIL_SMTP_IPV4) ||
        !['465', '587'].includes(env.IMAD_ACCESS_MAIL_SMTP_PORT) ||
        !/^[^\s@]+@gmail\.com$/.test(env.IMAD_ACCESS_MAIL_EXPECTED_SENDER || '')) throw Error('Invalid isolated sender profile');
    return { database: db.pathname.slice(1), role: db.username };
}
async function drain(env = process.env, load = () => ({
    prisma: require('../backend/dist/lib/prisma.js').prisma,
    processAccessMail: require('../backend/dist/lib/password-reset.js').processAccessMail,
})) {
    const expected = validate(env); // Before runtime imports or database access.
    const { prisma, processAccessMail } = load();
    try {
        const [db] = await prisma.$queryRawUnsafe(`SELECT current_database() AS database, current_user AS role,
            EXISTS(SELECT 1 FROM pg_roles r WHERE r.rolname=current_user AND NOT r.rolsuper AND NOT r.rolcreatedb
                AND NOT r.rolcreaterole AND NOT r.rolreplication AND NOT r.rolbypassrls
                AND NOT EXISTS(SELECT 1 FROM pg_auth_members WHERE member=r.oid OR roleid=r.oid)) AS restricted`);
        const identity = await prisma.storeInstallation.findUnique({ where: { id: 'installation' } });
        if (!db.restricted || db.database !== expected.database || db.role !== expected.role || !identity?.initialized ||
            identity.storeId !== env.STORE_INSTANCE_ID || identity.companyId !== null) throw Error('Sender identity refused');
        const cfg = await prisma.gmailConfig.findUnique({ where: { id: 'gmail' } });
        if (!cfg?.enabled) return { enabled: false, claimed: 0, sent: 0, failed: 0 };
        if (!cfg.passwordCiphertext || cfg.smtpHost !== 'smtp.gmail.com' ||
            cfg.port !== Number(env.IMAD_ACCESS_MAIL_SMTP_PORT) || cfg.gmailUser !== env.IMAD_ACCESS_MAIL_EXPECTED_SENDER)
            throw Error('Sender configuration changed');
        return await processAccessMail();
    } finally { await prisma.$disconnect(); }
}
module.exports = { validate, drain };
if (require.main === module) (async () => {
    try {
        if (process.argv.length !== 2) throw Error();
        const result = await drain();
        console.log(JSON.stringify({ completedAt: new Date().toISOString(), ...result }));
        if (result.failed) process.exitCode = 1;
    } catch { console.error('Service d’envoi non validé. Contrôler son profil privé et son identité.'); process.exitCode = 1; }
})();
