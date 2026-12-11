const { test } = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { spawnSync } = require('node:child_process');
const { target, checkDomain, probe, resolveAddresses } = require('../scripts/check-store-domain.cjs');
const origin = 'https://boutique.example';
const ip = '8.8.8.8'; // Only injected transports in these tests; no request to this address.
const future = days => new Date(Date.now() + days * 86400000).toISOString();
test('Rejects credentials, profiles, paths, HTTP, IP origins and unexpected ports before any lookup', async () => {
    let calls = 0;
    for (const url of ['http://boutique.example', origin + '/', origin + '/admin', origin + '?token=private',
        'https://user:private@boutique.example', 'https://8.8.8.8', 'https://localhost', origin + ':8443',
        'https://-invalid.example', '/private/store.env']) {
        await assert.rejects(checkDomain(url, ip, { lookup: async () => { calls++; } }));
    }
    assert.equal(calls, 0);
    for (const address of ['', '127.0.0.1', '10.0.0.1', '169.254.169.254', '192.168.0.1', '100.64.0.1',
        '172.31.1.1', '192.0.0.1', '192.0.0.170', '192.0.2.1', '198.51.100.1', '203.0.113.1', '224.1.1.1', '::1', 'not-an-IP'])
        assert.throws(() => target(origin, address));
});
test('Checks each resolved public IP, allowing several addresses on a known server/CDN set', async () => {
    const probed = [];
    const result = await checkDomain(origin, ip + ',1.1.1.1', {
        lookup: async (host, options) => {
            assert.equal(host, 'boutique.example'); assert.equal(options.all, true);
            return [{ address: ip, family: 4 }, { address: '1.1.1.1', family: 4 }, { address: ip, family: 4 }];
        }, probe: async (host, address) => { assert.equal(host, 'boutique.example'); probed.push(address); return { expiresAt: future(30) }; },
    });
    assert.equal(result.ready, true); assert.deepEqual(probed, [ip, '1.1.1.1']);
    assert.equal(result.checks.length, 3); assert.match(result.scope, /non attestés/);
});
test('Stale, private, mixed and IPv6 DNS destinations stop before HTTPS, not just before the first IP', async () => {
    let requests = 0;
    for (const records of [[], [{ address: '1.1.1.1', family: 4 }],
        [{ address: ip, family: 4 }, { address: '127.0.0.1', family: 4 }],
        [{ address: ip, family: 4 }, { address: '2606:4700:4700::1111', family: 6 }]]) {
        const r = await checkDomain(origin, ip, { lookup: async () => records, probe: async () => { requests++; } });
        assert.equal(r.ready, false); assert.equal(r.checks[0].reason, 'DNS_UNEXPECTED_OR_IPV6');
    }
    assert.equal(requests, 0);
});
test('Lookup failure and stalled lookup fail closed with no private resolver error in the report', async () => {
    const r = await checkDomain(origin, ip, { lookup: async () => { throw new Error('resolver-private-detail'); } });
    assert.equal(r.ready, false); assert.doesNotMatch(JSON.stringify(r), /resolver-private-detail/);
    await assert.rejects(resolveAddresses('boutique.example', () => new Promise(() => {}), 5), /DNS_TIMEOUT/);
});
test('An expiring or failed address prevents passing even when another address succeeds', async () => {
    for (const failure of ['expires', 'transport']) {
        const r = await checkDomain(origin, ip + ',1.1.1.1', {
            lookup: async () => [{ address: ip, family: 4 }, { address: '1.1.1.1', family: 4 }],
            probe: async (_host, address) => {
                if (address === ip) return { expiresAt: future(60) };
                if (failure === 'transport') throw new Error('private certificate content');
                return { expiresAt: future(2) };
            },
        });
        assert.equal(r.ready, false); assert.equal(r.checks[1].ready, true); assert.equal(r.checks[2].ready, false);
        assert.doesNotMatch(JSON.stringify(r), /private certificate content/);
    }
});
function transport({ status = 200, type = 'application/json; charset=utf-8', body = '{"status":"ok"}',
    authorized = true, certificate = { valid_to: future(60) }, stalled = false, broken = false } = {}) {
    let options, destroyed = false, calls = 0;
    return {
        request(opts, callback) {
            options = opts; calls++;
            const req = new EventEmitter();
            req.destroy = () => { destroyed = true; };
            req.end = () => process.nextTick(() => {
                if (stalled) return;
                if (broken) return req.emit('error', new Error('private transport detail'));
                const res = new EventEmitter();
                res.statusCode = status; res.headers = { 'content-type': type, location: 'https://foreign.example' };
                res.socket = { authorized, getPeerCertificate: () => certificate };
                res.destroy = () => { destroyed = true; };
                callback(res);
                res.emit('data', Buffer.from(body)); res.emit('end');
            });
            return req;
        },
        read: () => ({ options, destroyed, calls }),
    };
}
test('HTTPS pins DNS while keeping the requested hostname for certificate and Host validation', async () => {
    const fake = transport(); const r = await probe('boutique.example', ip, fake.request);
    assert.ok(r.expiresAt);
    const opts = fake.read().options;
    assert.equal(opts.method, 'GET'); assert.equal(opts.path, '/health'); assert.equal(opts.port, 443);
    assert.equal(opts.hostname, 'boutique.example'); assert.equal(opts.servername, 'boutique.example');
    assert.equal(opts.rejectUnauthorized, true); assert.equal(opts.minVersion, 'TLSv1.2'); assert.equal(opts.agent, false);
    assert.equal(opts.headers.Authorization, undefined); assert.equal(opts.headers.Cookie, undefined);
    for (const all of [false, true]) opts.lookup('ignored-rebind.example', { all }, (error, answer, family) => {
        assert.equal(error, null);
        assert.deepEqual(answer, all ? [{ address: ip, family: 4 }] : ip);
        if (!all) assert.equal(family, 4);
    });
});
test('Redirects, wrong health, untrusted TLS, large replies, network errors and stalled sockets are refused', async () => {
    for (const config of [{ status: 301 }, { status: 503 }, { type: 'text/html' },
        { body: '{"status":"down"}' }, { body: 'invalid private body' }, { authorized: false },
        { certificate: {} }, { certificate: { valid_to: 'invalid' } },
        { body: ' '.repeat(8193) }, { broken: true }, { stalled: true }]) {
        const fake = transport(config);
        await assert.rejects(probe('boutique.example', ip, fake.request, 15), /HTTPS_UNVERIFIED/);
        assert.equal(fake.read().calls, 1); assert.equal(fake.read().destroyed, true);
    }
});
test('CLI never echoes a supplied secret and accepts no store profile', () => {
    const r = spawnSync(process.execPath, ['scripts/check-store-domain.cjs', 'https://user:private-secret@boutique.example', ip], { encoding: 'utf8' });
    assert.equal(r.status, 1); assert.doesNotMatch(r.stdout + r.stderr, /private-secret|user:|boutique\.example/);
    const profile = spawnSync(process.execPath, ['scripts/check-store-domain.cjs', '/private/store.env'], { encoding: 'utf8' });
    assert.equal(profile.status, 1); assert.doesNotMatch(profile.stdout + profile.stderr, /store\.env/);
});
