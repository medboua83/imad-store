import { test } from "node:test";
import assert from "node:assert/strict";
import { EventEmitter } from "node:events";
import { generateKeyPairSync, randomUUID } from "node:crypto";
import { createStoreReader, publicOperatorIpv4 } from "../backend/src/operator/transport";
import {
  signSupportJwt,
  verifySupportJwt,
  publicSupportKey,
  exactOrigin,
  scopeSchema,
} from "../backend/src/lib/support-protocol";
const origin = "https://store.example.invalid",
  grant = "a".repeat(24),
  token = "b".repeat(64);
const pair = generateKeyPairSync("rsa", { modulusLength: 2048 }),
  pub = publicSupportKey(pair.publicKey.export({ format: "pem", type: "spki" }).toString()),
  issuer = randomUUID();
test("Signed requests bind algorithm, public key fingerprint, audience, issuer and expiry", () => {
  assert.throws(() =>
    publicSupportKey(pair.privateKey.export({ format: "pem", type: "pkcs8" }).toString()),
  );
  const proof = signSupportJwt(
    { purpose: "fixture" },
    pair.privateKey,
    pub.fingerprint,
    origin,
    issuer,
    60,
  );
  assert.equal(
    (verifySupportJwt(proof, pub.key, pub.fingerprint, origin, issuer) as any).purpose,
    "fixture",
  );
  for (const [fingerprint, audience, iss] of [
    ["wrong", origin, issuer],
    [pub.fingerprint, "https://other.example.invalid", issuer],
    [pub.fingerprint, origin, randomUUID()],
  ])
    assert.throws(() => verifySupportJwt(proof, pub.key, fingerprint, audience, iss));
  assert.throws(() =>
    verifySupportJwt(
      signSupportJwt({}, pair.privateKey, pub.fingerprint, origin, issuer, -1),
      pub.key,
      pub.fingerprint,
      origin,
      issuer,
    ),
  );
  for (const url of [
    "http://store.example.invalid",
    "https://store.example.invalid/",
    "https://user:pw@store.example.invalid",
    "https://store.example.invalid/path",
  ])
    assert.throws(() => exactOrigin(url));
  for (const scopes of [[], ["orders", "orders"], ["payments"]])
    assert.equal(scopeSchema.safeParse(scopes).success, false);
});
test("Only public IPv4 destinations are permitted, including every DNS answer", async () => {
  for (const ip of [
    "127.0.0.1",
    "10.1.1.1",
    "192.168.2.3",
    "169.254.169.254",
    "100.64.0.1",
    "172.31.1.1",
    "198.18.0.1",
    "203.0.113.2",
    "192.0.2.1",
    "224.0.0.1",
    "::1",
    "::ffff:127.0.0.1",
  ])
    assert.equal(publicOperatorIpv4(ip), false, ip);
  assert.equal(publicOperatorIpv4("8.8.8.8"), true);
  for (const answers of [
    [{ address: "127.0.0.1" }],
    [{ address: "8.8.8.8" }, { address: "10.0.0.1" }],
    [],
  ])
    await assert.rejects(
      createStoreReader({
        lookup: async () => answers as any,
        request: () => {
          throw Error("Network must not run");
        },
      } as any)(origin, grant, "orders", token, "proof"),
      /Destination/,
    );
});
function reader(
  status = 200,
  body: any = {
    success: true,
    data: {
      storeId: randomUUID(),
      grantId: grant,
      requestId: randomUUID(),
      operatorId: grant,
      scopes: ["orders"],
      resource: "orders",
      expiresAt: new Date(Date.now() + 60000).toISOString(),
      checkedAt: new Date().toISOString(),
      result: { statuses: [] },
    },
  },
  event?: string,
) {
  let captured: any;
  const result = createStoreReader({
    lookup: async () => [{ address: "8.8.8.8", family: 4 }] as any,
    request: ((options: any, cb: any) => {
      captured = options;
      const req = new EventEmitter() as any;
      req.destroy = () => {};
      req.end = () =>
        queueMicrotask(() => {
          if (event === "timeout") return req.emit("timeout");
          if (event === "error") return req.emit("error", Error("PRIVATE SECRET"));
          const res = new EventEmitter() as any;
          res.statusCode = status;
          res.destroy = () => {};
          cb(res);
          if (event === "aborted") return res.emit("aborted");
          res.emit("data", Buffer.from(typeof body === "string" ? body : JSON.stringify(body)));
          res.emit("end");
        });
      return req;
    }) as any,
  });
  return { result, options: () => captured };
}
test("HTTPS reads pin the approved DNS answer, verify certificates, use fixed GET paths and no redirects", async () => {
  const r = reader();
  await r.result(origin, grant, "orders", token, "signed-proof");
  const o = r.options();
  assert.equal(o.rejectUnauthorized, true);
  assert.equal(o.servername, "store.example.invalid");
  assert.equal(o.minVersion, "TLSv1.2");
  assert.equal(o.agent, false);
  assert.equal(o.method, "GET");
  assert.equal(o.path, "/api/support/access/" + grant + "/orders");
  assert.equal(o.headers.DNT, "1");
  o.lookup("ignored", { all: true }, (e: any, addresses: any) => {
    assert.equal(e, null);
    assert.deepEqual(addresses, [{ address: "8.8.8.8", family: 4 }]);
  });
  await assert.rejects(reader(302).result(origin, grant, "orders", token, "proof"), /pas confirmé/);
});
test("Truncated, oversized, malformed and failed reads give bounded sanitized errors without credentials", async () => {
  for (const r of [
    reader(200, "x".repeat(131073)),
    reader(200, "{"),
    reader(200, { success: true, data: {} }),
    reader(200, undefined, "aborted"),
    reader(200, undefined, "timeout"),
    reader(200, undefined, "error"),
  ])
    await assert.rejects(r.result(origin, grant, "orders", token, "proof"), (e) => {
      assert.doesNotMatch(String(e), /PRIVATE SECRET|bbbbbbbb/);
      return true;
    });
  await assert.rejects(
    reader(403).result(origin, grant, "orders", token, "proof"),
    (e: any) => e.status === 403,
  );
  await assert.rejects(
    reader().result(origin, grant, "orders/../../settings" as any, token, "proof"),
  );
  await assert.rejects(
    createStoreReader({
      lookup: async () => [{ address: "8.8.8.8" }] as any,
      request: () => {
        throw Error("PRIVATE SECRET");
      },
    } as any)(origin, grant, "orders", token, "proof"),
    /non confirmée/,
  );
});
