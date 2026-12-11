#!/usr/bin/env node
// Read-only installation check. No profile, credentials, cookies or DNS writes.
const dns = require('node:dns/promises');
const https = require('node:https');
const { isIP } = require('node:net');

function publicIpv4(ip) {
    if (isIP(ip) !== 4) return false;
    const [a, b, c, d] = ip.split('.').map(Number);
    return !(a === 0 || a === 10 || a === 127 || a >= 224 ||
        (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) ||
        (a === 192 && b === 0 && (c === 2 || (c === 0 && ![9, 10].includes(d)))) || (a === 192 && b === 88 && c === 99) ||
        (a === 198 && [18, 19].includes(b)) || (a === 198 && b === 51 && c === 100) ||
        (a === 203 && b === 0 && c === 113));
}
function target(origin, addresses) {
    const url = new URL(origin);
    if (url.protocol !== 'https:' || url.origin !== origin || url.username || url.password || url.port ||
        isIP(url.hostname) || !url.hostname.includes('.') || url.hostname.length > 253 ||
        url.hostname.split('.').some(label => !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(label)))
        throw new Error('ORIGIN_INVALID');
    if (typeof addresses !== 'string') throw new Error('EXPECTED_IP_INVALID');
    const expected = [...new Set(addresses.split(',').map(x => x.trim()))];
    if (!expected.length || expected.length > 8 || expected.some(ip => !publicIpv4(ip))) throw new Error('EXPECTED_IP_INVALID');
    return { hostname: url.hostname, expected };
}
async function resolveAddresses(hostname, lookup = dns.lookup, timeoutMs = 5000) {
    let timer;
    try {
        return await Promise.race([
            lookup(hostname, { all: true, verbatim: true }),
            new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('DNS_TIMEOUT')), timeoutMs); }),
        ]);
    } finally { clearTimeout(timer); }
}
function probe(hostname, address, request = https.request, timeoutMs = 10000) {
    return new Promise((resolve, reject) => {
        let req, timer, settled = false;
        const finish = (error, value) => {
            if (settled) return;
            settled = true; clearTimeout(timer);
            if (error) { req?.destroy(); reject(new Error('HTTPS_UNVERIFIED')); }
            else resolve(value);
        };
        try {
            req = request({ hostname, port: 443, path: '/health', method: 'GET',
                agent: false, servername: hostname, rejectUnauthorized: true, minVersion: 'TLSv1.2',
                headers: { Accept: 'application/json', DNT: '1', 'User-Agent': 'Imad-Store-Domain-Check/1' },
                lookup: (_host, options, cb) => options?.all
                    ? cb(null, [{ address, family: 4 }]) : cb(null, address, 4),
            }, response => {
                // Never follow even a same-domain redirect; do not retain response bodies.
                if (response.statusCode !== 200 || !/^application\/json(?:\s*;|$)/i.test(response.headers['content-type'] || '')) {
                    finish(new Error()); response.destroy(); return;
                }
                const certificate = response.socket?.getPeerCertificate?.();
                if (response.socket?.authorized !== true || !certificate?.valid_to) {
                    finish(new Error()); response.destroy(); return;
                }
                let size = 0; const chunks = [];
                response.on('data', chunk => {
                    size += Buffer.byteLength(chunk);
                    if (size > 8192) { finish(new Error()); response.destroy(); }
                    else chunks.push(Buffer.from(chunk));
                });
                response.on('error', () => finish(new Error()));
                response.on('aborted', () => finish(new Error()));
                response.on('end', () => {
                    try {
                        const body = JSON.parse(Buffer.concat(chunks).toString('utf8'));
                        const expiresAt = new Date(certificate.valid_to).toISOString();
                        if (body.status !== 'ok') throw new Error();
                        finish(null, { expiresAt });
                    } catch { finish(new Error()); }
                });
            });
            req.on('error', () => finish(new Error()));
            timer = setTimeout(() => finish(new Error()), timeoutMs);
            req.end();
        } catch { finish(new Error()); }
    });
}
async function checkDomain(origin, addresses, deps = {}) {
    const { hostname, expected } = target(origin, addresses);
    const result = { checkedAt: new Date().toISOString(), origin, ready: false, checks: [],
        scope: 'DNS IPv4 public, certificat TLS et GET /health. Identité de boutique, SMTP et recette commerciale non attestés.' };
    let resolved;
    try { resolved = await resolveAddresses(hostname, deps.lookup); }
    catch { result.checks.push({ id: 'dns', ready: false, reason: 'DNS_UNAVAILABLE' }); return result; }
    // IPv6 requires a separate acceptance; never silently ignore a possibly stale AAAA.
    if (!Array.isArray(resolved) || !resolved.length || resolved.length > 16 ||
        resolved.some(x => x.family !== 4 || !publicIpv4(x.address) || !expected.includes(x.address))) {
        result.checks.push({ id: 'dns', ready: false, reason: 'DNS_UNEXPECTED_OR_IPV6' }); return result;
    }
    const ips = [...new Set(resolved.map(x => x.address))];
    result.checks.push({ id: 'dns', ready: true, addresses: ips });
    for (const address of ips) {
        try {
            const { expiresAt } = await (deps.probe || probe)(hostname, address);
            const daysRemaining = Math.floor((Date.parse(expiresAt) - Date.now()) / 86400000);
            if (!Number.isFinite(daysRemaining)) throw new Error();
            result.checks.push({ id: 'https', address, ready: daysRemaining >= 14,
                expiresAt, daysRemaining, ...(daysRemaining < 14 ? { reason: 'CERTIFICATE_EXPIRING' } : {}) });
        } catch { result.checks.push({ id: 'https', address, ready: false, reason: 'HTTPS_UNVERIFIED' }); }
    }
    result.ready = result.checks.every(x => x.ready);
    return result;
}
module.exports = { checkDomain, target, publicIpv4, probe, resolveAddresses };
if (require.main === module) (async () => {
    try {
        if (process.argv.length !== 4) throw new Error();
        const result = await checkDomain(process.argv[2], process.argv[3]);
        console.log(JSON.stringify(result, null, 2)); process.exitCode = result.ready ? 0 : 1;
    } catch {
        console.error('Contrôle refusé : origine HTTPS exacte et IPv4 publiques attendues requises. Aucun profil ni secret accepté.');
        process.exitCode = 1;
    }
})();
