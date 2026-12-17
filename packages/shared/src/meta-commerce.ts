export function purchaseUsdValue(value: number, madPerUsd?: number | null): number | null {
    if (!Number.isFinite(value) || value < 0 || !madPerUsd ||
        !Number.isFinite(madPerUsd) || madPerUsd < 0.000001 || madPerUsd > 1000000) return null;
    const converted = Math.round((value / madPerUsd + Number.EPSILON) * 100) / 100;
    return Number.isFinite(converted) ? converted : null;
}

export const metaPurchaseId = (id: string) => "order-" + id;
export const metaServerNotice = "meta-server-v1";
