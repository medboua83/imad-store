import { AppError } from "../middleware/error.middleware";

// A deployment-owned path, never an arbitrary URL supplied by an administrator or visitor.
export function adaptivePort() {
  const port = process.env.IMAD_LIVE_HLS_PORT ?? "";
  return /^[1-9]\d{3,4}$/.test(port) && Number(port) >= 1024 && Number(port) <= 65535
    ? Number(port)
    : null;
}

export function liveVideoConfiguration() {
  const path = process.env.IMAD_LIVE_MEDIAMTX_PATH ?? "";
  const available =
    process.env.IMAD_LIVE_MEDIAMTX_ENABLED === "true" && /^[a-z0-9][a-z0-9-]{2,63}$/.test(path);
  return {
    mediamtxAvailable: available,
    playerUrl: available ? `/media-live/webrtc/${path}` : null,
    whipUrl: available ? `/media-live/webrtc/${path}/whip` : null,
  };
}

export function assertLiveVideo(provider: string, videoId: string | null) {
  if (provider === "MEDIAMTX") {
    if (!liveVideoConfiguration().mediamtxAvailable)
      throw new AppError("Le serveur vidéo de cette boutique n’est pas encore activé.", 409);
    if (videoId) throw new AppError("Aucun identifiant YouTube n’est attendu pour MediaMTX.", 400);
  }
}
