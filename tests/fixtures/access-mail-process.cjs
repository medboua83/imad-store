// Isolated acceptance child only; never loads an installed merchant profile or SMTP.
const { createHash } = require('node:crypto');
const u = new URL(process.env.DATABASE_URL);
if (process.env.IMAD_TEST_MAIL_PROCESS !== 'true' || u.hostname !== '127.0.0.1' || !/^\/imad_ci_[a-f0-9]{16}$/.test(u.pathname)) throw Error('Disposable local mail test only');
globalThis.fetch = async () => { throw Error('External fetch forbidden in mail acceptance'); };
const { drain } = require('../../scripts/access-mail-once.cjs');
const { prisma } = require('../../backend/dist/lib/prisma.js');
const { processAccessMail } = require('../../backend/dist/lib/password-reset.js');
const calls = [];
drain(process.env, () => ({ prisma, processAccessMail: () => processAccessMail(async (address, token, kind) => {
    if (address !== 'sender-reader@example.invalid') throw Error('Unexpected fixture recipient');
    calls.push({ kind, tokenHash: createHash('sha256').update(token).digest('hex') });
    if (process.env.IMAD_TEST_MAIL_FAILURE === 'true') throw Error('Fictitious ambiguous send');
}) })).then(result => console.log(JSON.stringify({ result, calls }))).catch(() => { console.error('Disposable mail acceptance failed'); process.exitCode = 1; });
