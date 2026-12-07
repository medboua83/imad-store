import { lstatSync, readFileSync } from "node:fs";
import { z } from "zod";
import {
  exactOrigin,
  publicSupportKey,
  supportRequestSchema,
  verifySupportJwt,
} from "./support-protocol";
import { AppError } from "../middleware/error.middleware";

export function supportPolicy() {
  const path = process.env.IMAD_SUPPORT_POLICY_FILE;
  if (!path) return null;
  try {
    const stat = lstatSync(path);
    if (
      !path.startsWith("/") ||
      !stat.isFile() ||
      stat.isSymbolicLink() ||
      stat.size > 12000 ||
      stat.mode & 0o022
    )
      throw new Error("Unsafe policy");
    const p = z
      .object({
        version: z.literal(1),
        portalId: z.uuid(),
        origin: z.string(),
        name: z.string().trim().min(1).max(120),
        publicKey: z.string().max(8000),
      })
      .strict()
      .parse(JSON.parse(readFileSync(path, "utf8")));
    exactOrigin(p.origin);
    return { ...p, ...publicSupportKey(p.publicKey) };
  } catch {
    throw new AppError("La connexion au portail doit être vérifiée par l’exploitant.", 503);
  }
}
export function decodeSupportRequest(token: string) {
  const policy = supportPolicy();
  if (!policy) throw new AppError("Le portail de support n’est pas configuré.", 409);
  const origin = exactOrigin(process.env.SITE_URL!);
  const request = supportRequestSchema.parse(
    verifySupportJwt(token, policy.key, policy.fingerprint, origin, policy.portalId),
  );
  const now = Math.floor(Date.now() / 1000);
  if (
    request.portalId !== policy.portalId ||
    request.portalOrigin !== policy.origin ||
    request.storeOrigin !== origin ||
    request.iat > now + 5 ||
    request.exp - request.iat > 300 ||
    request.exp <= request.iat
  )
    throw new AppError("Cette demande ne correspond pas à cette boutique.", 403);
  return { policy, request };
}
