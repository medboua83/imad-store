import { z } from "zod";
import { adaptivePort, liveVideoConfiguration } from "./live-video";

// Only aggregate counts and signal availability leave this module.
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

type Snapshot = { videoSignal: boolean | null; videoViewers: number | null };
const unknown: Snapshot = { videoSignal: null, videoViewers: null };

async function sample(port: number, path: string): Promise<Snapshot> {
  let videoSignal: boolean | null = null;
  try {
    const response = await fetch(
      `http://127.0.0.1:${port}/v3/webrtcsessions/list?itemsPerPage=1000`,
      { redirect: "error", signal: AbortSignal.timeout(600) },
    );
    if (!response.ok) return unknown;
    const { items, itemCount } = sessions.parse(await response.json());
    if (items.length !== itemCount) return unknown;
    const peers = items.filter((x) => x.path === path && x.peerConnectionEstablished);
    videoSignal = peers.some((x) => x.state === "publish");
    if (!videoSignal) return { videoSignal, videoViewers: 0 };
    const webRTC = peers.filter((x) => x.state === "read" && x.outboundRTPPackets > 0).length;
    const hls = adaptivePort();
    if (!hls) return { videoSignal, videoViewers: webRTC };
    const reading = await fetch(`http://127.0.0.1:${hls}/readers`, {
      redirect: "error",
      signal: AbortSignal.timeout(300),
    });
    if (!reading.ok) return { videoSignal, videoViewers: null };
    const stats = z
      .object({ path: z.literal(path), readers: z.number().int().min(0).max(5000) })
      .parse(await reading.json());
    return { videoSignal, videoViewers: webRTC + stats.readers };
  } catch {
    return { videoSignal, videoViewers: null };
  }
}

// One shared request per active broadcast, even if many pages refresh at once.
let cache: { key: string; expires: number; snapshot: Promise<Snapshot> } | undefined;
export async function videoStatus(session: { id: string; status: string; videoProvider: string }) {
  if (session.status !== "LIVE" || session.videoProvider !== "MEDIAMTX") return unknown;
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
    return unknown;
  const key = JSON.stringify([session.id, path, port, adaptivePort()]);
  const now = Date.now();
  if (!cache || cache.key !== key || cache.expires <= now) {
    cache = { key, expires: now + 2000, snapshot: sample(port, path) };
  }
  return cache.snapshot;
}
