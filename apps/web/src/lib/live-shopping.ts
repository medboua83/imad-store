import api, { type Product } from "./api";
export type LiveProduct = Pick<
  Product,
  | "id"
  | "slug"
  | "reference"
  | "nameFr"
  | "nameAr"
  | "nameEn"
  | "price"
  | "quantityDiscounts"
  | "freeShipping"
  | "images"
  | "colorPhotos"
  | "variants"
>;
export type LivePublic = {
  id: string;
  title: string;
  status: "DRAFT" | "SCHEDULED" | "LIVE" | "ENDED";
  videoId: string | null;
  videoProvider?: "YOUTUBE" | "MEDIAMTX";
  adaptive?: boolean;
  videoSignal?: boolean | null;
  videoViewers?: number | null;
  mediaPlayerUrl?: string | null;
  scheduledAt: string | null;
  startedAt: string | null;
  endedAt: string | null;
  revision: number;
  presentationId: string | null;
  product: LiveProduct | null;
};
export type LiveDefinition = {
  title: string;
  productIds: string[];
  videoId: string;
  videoProvider?: "YOUTUBE" | "MEDIAMTX";
  scheduledAt: string | null;
};
export type LiveAdmin = Omit<LiveDefinition, "videoId"> &
  Omit<LivePublic, "product" | "presentationId" | "videoId"> & {
    videoId: string | null;
    currentIndex: number;
    audience: { optedInPages: number; measuredAt: string };
    presentations: {
      id: string;
      productId: string;
      productName: string;
      productReference: string;
      revision: number;
      createdAt: string;
    }[];
    productLabels: {
      id: string;
      nameFr: string;
      reference: string;
      image: string | null;
      price: number;
    }[];
    stats: {
      orders: number;
      delivered: number;
      cancelled: number;
      orderedAmount: number;
      paidAmount: number;
    } | null;
  };
export type LivePin = { token: string; expiresAt: string; product: LiveProduct };
export type LiveVideoConfiguration = {
  mediamtxAvailable: boolean;
  playerUrl: string | null;
  whipUrl: string | null;
};
export async function readLiveVideoConfiguration(
  signal?: AbortSignal,
): Promise<LiveVideoConfiguration> {
  return (await api.get("/live/video", { signal })).data.data;
}
export async function readLive(id?: string, signal?: AbortSignal): Promise<LivePublic | null> {
  return (await api.get("/live/" + (id ? encodeURIComponent(id) : "active"), { signal })).data.data;
}
export async function readLives(signal?: AbortSignal): Promise<LiveAdmin[]> {
  return (await api.get("/live/sessions", { signal })).data.data;
}
export async function createLive(definition: LiveDefinition): Promise<LiveAdmin> {
  return (await api.post("/live/sessions", definition)).data.data;
}
export async function actLive(
  id: string,
  action: string,
  expectedRevision: number,
  definition?: LiveDefinition,
  productId?: string,
) {
  return (
    await api.post(`/live/sessions/${encodeURIComponent(id)}/action`, {
      action,
      expectedRevision,
      ...(definition ? { definition } : {}),
      ...(productId ? { productId } : {}),
    })
  ).data.data;
}
export async function pinLive(id: string, presentationId: string): Promise<LivePin> {
  return (await api.post(`/live/${encodeURIComponent(id)}/checkout`, { presentationId })).data.data;
}
export async function livePresence(id: string, pageId: string, consent: boolean) {
  await api.post(`/live/${encodeURIComponent(id)}/presence`, { pageId, consent });
}
