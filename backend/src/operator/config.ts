import { createPrivateKey, createPublicKey } from "node:crypto";
import { lstatSync, readFileSync } from "node:fs";
import { exactOrigin, publicSupportKey } from "../lib/support-protocol";
import { z } from "zod";

export function operatorConfig() {
  if (process.env.IMAD_OPERATOR_MODE !== "true")
    throw new Error("Dedicated operator process required");
  const instanceId = z.uuid().parse(process.env.OPERATOR_INSTANCE_ID),
    origin = exactOrigin(process.env.OPERATOR_ORIGIN!);
  if (
    process.env.SITE_URL !== origin ||
    process.env.CORS_ORIGIN !== origin ||
    process.env.STORE_INSTANCE_ID ||
    process.env.CRM_COMPANY_ID ||
    process.env.STORE_SETUP_MODE
  )
    throw new Error("Separate operator profile required");
  if (
    !process.env.OPERATOR_DATABASE_URL ||
    process.env.OPERATOR_DATABASE_URL !== process.env.DATABASE_URL
  )
    throw new Error("Dedicated operator database required");
  const file = process.env.OPERATOR_SIGNING_KEY_FILE!,
    stat = lstatSync(file);
  if (
    !file.startsWith("/") ||
    !stat.isFile() ||
    stat.isSymbolicLink() ||
    stat.size > 12000 ||
    stat.mode & 0o077
  )
    throw new Error("Private signing key required");
  const privateKey = createPrivateKey(readFileSync(file)),
    publicKey = createPublicKey(privateKey).export({ format: "pem", type: "spki" }).toString();
  const key = publicSupportKey(publicKey);
  const origins = (process.env.OPERATOR_ALLOWED_STORE_ORIGINS ?? "")
    .split(",")
    .filter(Boolean)
    .map(exactOrigin);
  if (origins.length > 100 || origins.includes(origin)) throw new Error("Invalid store origins");
  return { instanceId, origin, privateKey, publicKey, ...key, origins };
}
