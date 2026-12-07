import { createHash, createPublicKey, randomUUID, type KeyObject } from "node:crypto";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { AppError } from "../middleware/error.middleware";

export const supportScopes = ["diagnostics", "catalogue", "orders"] as const;
export type SupportScope = (typeof supportScopes)[number];
export const scopeSchema = z
  .array(z.enum(supportScopes))
  .min(1)
  .max(3)
  .refine((v) => new Set(v).size === v.length);
export const exactOrigin = (value: string) => {
  const u = new URL(value);
  if (u.protocol !== "https:" || u.origin !== value || u.username || u.password)
    throw new Error("Exact HTTPS origin required");
  return u.origin;
};
export function publicSupportKey(pem: string) {
  if (
    !/^-----BEGIN (?:RSA )?PUBLIC KEY-----\r?\n[\s\S]+\r?\n-----END (?:RSA )?PUBLIC KEY-----\s*$/.test(
      pem,
    )
  )
    throw new Error("Public key PEM required; never distribute a private key");
  const key = createPublicKey(pem);
  if (key.asymmetricKeyType !== "rsa" || (key.asymmetricKeyDetails?.modulusLength ?? 0) < 2048)
    throw new Error("RSA key required");
  const fingerprint = createHash("sha256")
    .update(key.export({ format: "der", type: "spki" }))
    .digest("hex");
  return { key, fingerprint };
}
const name = z
  .string()
  .trim()
  .min(1)
  .max(120)
  .refine((v) => !/[\x00-\x1f<>]/.test(v));
export const supportRequestSchema = z
  .object({
    purpose: z.literal("support-request-v1"),
    portalId: z.uuid(),
    portalOrigin: z.string().refine((v) => {
      try {
        exactOrigin(v);
        return true;
      } catch {
        return false;
      }
    }),
    operatorId: z.string().regex(/^[a-f0-9]{24}$/),
    operatorName: name,
    operatorEmail: z.email().max(254),
    storeOrigin: z.string(),
    requestId: z.uuid(),
    iat: z.number().int(),
    exp: z.number().int(),
    aud: z.string(),
    iss: z.string(),
  })
  .strict();
export type SupportRequest = z.infer<typeof supportRequestSchema>;
export function verifySupportJwt(
  token: string,
  key: KeyObject,
  fingerprint: string,
  audience: string,
  issuer: string,
) {
  if (token.length > 6000) throw new AppError("Preuve de support invalide.", 403);
  try {
    const decoded = jwt.verify(token, key, {
      algorithms: ["RS256"],
      audience,
      issuer,
      complete: true,
    });
    if (decoded.header.kid !== fingerprint || decoded.header.typ !== "JWT")
      throw new Error("Wrong key");
    return decoded.payload;
  } catch {
    throw new AppError("Preuve de support invalide ou expirée.", 403);
  }
}
export function signSupportJwt(
  value: object,
  privateKey: KeyObject,
  fingerprint: string,
  audience: string,
  issuer: string,
  lifetime: number,
) {
  return jwt.sign(value, privateKey, {
    algorithm: "RS256",
    keyid: fingerprint,
    audience,
    issuer,
    expiresIn: lifetime,
  });
}
export const tokenDigest = (token: string) =>
  createHash("sha256")
    .update("imad-support-v1\0" + token)
    .digest("hex");
export const newRequestId = () => randomUUID();
export const supportReplySchema = z
  .object({
    storeId: z.uuid(),
    grantId: z.string().regex(/^[a-f0-9]{24}$/),
    requestId: z.uuid(),
    operatorId: z.string().regex(/^[a-f0-9]{24}$/),
    scopes: scopeSchema,
    resource: z.enum(supportScopes),
    expiresAt: z.iso.datetime(),
    checkedAt: z.iso.datetime(),
    result: z.record(z.string(), z.unknown()),
  })
  .strict();
