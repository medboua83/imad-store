import { z } from "zod";
import { liveVideoConfiguration } from "./live-video";

// Control API values never leave this module. Only an aggregate goes to the browser.
const sessions = z.object({
  itemCount: z.number().int().nonnegative(),
  items: z.array(
    z.object({
      path: z.string(),
      state: z.string(),
      peerConnectionEstablished: z.boolean(),
      outboundRTPPackets: z.number().int().nonnegative(),
    }),
  ),
});

async function sample(port: number, path: string): Promise<number | null> {
  try {
    const response = await fetch(
      `http://127.0.0.1:${port}/v3/webrtcsessions/list?itemsPerPage=1000`,
      { redirect: "error", signal: AbortSignal.timeout(600) },
    );
    if (!response.ok) return null;
    const { items, itemCount } = sessions.parse(await response.json());
    if (items.length !== itemCount) return null;
    const peers = items.filter((x) => x.path === path && x.peerConnectionEstablished);
    if (!peers.some((x) => x.state === "publish")) return 0;
    return peers.filter((x) => x.state === "read" && x.outboundRTPPackets > 0).length;
  } catch {
    return null;
  }
}

// One shared request per active broadcast, even if many pages refresh at once.
let cache: { key: string; expires: number; count: Promise<number | null> } | undefined;
export async function videoViewers(session: { id: string; status: string; videoProvider: string }) {
  if (session.status !== "LIVE" || session.videoProvider !== "MEDIAMTX") return null;
  const path = process.env.IMAD_LIVE_MEDIAMTX_PATH;
  const rawPort = process.env.IMAD_LIVE_MEDIAMTX_API_PORT ?? "";
  const port = Number(rawPort);
  if (
    !liveVideoConfiguration().mediamtxAvailable ||
    !path ||
    !/^[1-9]\d{3,4}$/.test(rawPort) ||
    port < 1024 ||
    port > 65535
  )
    return null;
  const key = JSON.stringify([session.id, path, port]);
  const now = Date.now();
  if (!cache || cache.key !== key || cache.expires <= now) {
    cache = { key, expires: now + 2000, count: sample(port, path) };
  }
  return cache.count;
}
