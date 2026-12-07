import https from "node:https";
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import {
  exactOrigin,
  supportReplySchema,
  supportScopes,
  type SupportScope,
} from "../lib/support-protocol";
import { AppError } from "../middleware/error.middleware";

export function publicOperatorIpv4(ip: string) {
  if (isIP(ip) !== 4) return false;
  const [a, b, c] = ip.split(".").map(Number);
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 192 && b === 0 && [0, 2].includes(c)) ||
    (a === 192 && b === 88 && c === 99) ||
    (a === 198 && [18, 19].includes(b)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113)
  );
}
export type StoreReader = (
  origin: string,
  grantId: string,
  resource: SupportScope,
  token: string,
  proof: string,
) => Promise<any>;
// Network capabilities are injected only by tests; production uses strict TLS and pinned public IPv4.
export function createStoreReader(
  deps: { lookup?: typeof lookup; request?: typeof https.request } = {},
): StoreReader {
  return async (origin, grantId, resource, token, proof) => {
    exactOrigin(origin);
    const url = new URL(origin);
    if (
      !/^[a-f0-9]{24}$/.test(grantId) ||
      !supportScopes.includes(resource) ||
      !/^[a-f0-9]{64}$/.test(token) ||
      proof.length > 6000
    )
      throw new AppError("Autorisation invalide.", 400);
    let timer: ReturnType<typeof setTimeout>;
    let addresses: Awaited<ReturnType<typeof lookup>> | any;
    try {
      addresses = await Promise.race([
        (deps.lookup ?? lookup)(url.hostname, { all: true, family: 4 }),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("DNS timeout")), 5000);
        }),
      ]);
    } catch {
      throw new AppError("La boutique ne peut pas être jointe.", 502);
    } finally {
      clearTimeout(timer!);
    }
    if (
      !Array.isArray(addresses) ||
      !addresses.length ||
      addresses.some((x) => !publicOperatorIpv4(x.address))
    )
      throw new AppError("Destination réseau de boutique refusée.", 502);
    const pinned = addresses[0].address;
    return await new Promise((resolve, reject) => {
      let settled = false;
      let deadline: ReturnType<typeof setTimeout> | undefined;
      const finish = (error?: Error, value?: unknown) => {
        if (settled) return;
        settled = true;
        clearTimeout(deadline);
        if (error) reject(error);
        else resolve(value);
      };
      const fail = () =>
        finish(
          new AppError(
            "Lecture de la boutique non confirmée. Consultez son historique avant de réessayer.",
            502,
          ),
        );
      let request: ReturnType<typeof https.request>;
      try {
        request = (deps.request ?? https.request)(
          {
            hostname: url.hostname,
            port: url.port || 443,
            method: "GET",
            path: `/api/support/access/${grantId}/${resource}`,
            agent: false,
            servername: url.hostname,
            timeout: 10000,
            rejectUnauthorized: true,
            minVersion: "TLSv1.2",
            headers: {
              Authorization: "Bearer " + token,
              "X-Operator-Proof": proof,
              DNT: "1",
              Accept: "application/json",
            },
            lookup: ((_name: any, options: any, cb: any) => {
              if (options?.all) cb(null, [{ address: pinned, family: 4 }]);
              else cb(null, pinned, 4);
            }) as any,
          },
          (response) => {
            let size = 0;
            const chunks: Buffer[] = [];
            response.on("data", (chunk) => {
              size += chunk.length;
              if (size > 131072) {
                response.destroy();
                fail();
              } else chunks.push(Buffer.from(chunk));
            });
            response.on("error", fail);
            response.on("aborted", fail);
            response.on("end", () => {
              if (response.statusCode !== 200)
                return finish(
                  new AppError(
                    response.statusCode === 403
                      ? "L’autorisation a expiré, a été révoquée ou ne permet pas cette rubrique."
                      : "La boutique n’a pas confirmé la lecture.",
                    response.statusCode === 403 ? 403 : 502,
                  ),
                );
              try {
                const result = JSON.parse(Buffer.concat(chunks).toString("utf8"));
                if (result.success !== true || !result.data) throw new Error("Invalid response");
                finish(undefined, supportReplySchema.parse(result.data));
              } catch {
                fail();
              }
            });
          },
        );
        request.on("timeout", () => {
          request.destroy();
          fail();
        });
        request.on("error", fail);
        deadline = setTimeout(() => {
          request.destroy();
          fail();
        }, 12000);
        request.end();
      } catch {
        fail();
      }
    });
  };
}
