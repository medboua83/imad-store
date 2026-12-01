/** Geometry for a compact, continuously moving collection ring. */
export function collectionDistance(item: number, position: number, count: number) {
  if (count <= 1) return 0;
  return ((((item - position + count / 2) % count) + count) % count) - count / 2;
}

export function collectionIndex(position: number, count: number) {
  return count > 0 ? ((Math.round(position) % count) + count) % count : 0;
}

/** Eight seconds per product: a readable hold followed by a smooth circular move. */
export function collectionAutoplay(elapsed: number) {
  const cycle = Math.floor(elapsed / 8000);
  const t = Math.max(0, Math.min(1, ((elapsed % 8000) - 5200) / 2800));
  return cycle + t * t * (3 - 2 * t);
}

export function collectionPose(item: number, position: number, count: number, width: number) {
  const distance = collectionDistance(item, position, count);
  const angle = (distance * 2 * Math.PI) / Math.max(6, count);
  const cosine = Math.cos(angle),
    sine = Math.sin(angle),
    depth = (cosine + 1) / 2;
  const radius = width < 640 ? width * 0.48 : Math.min(width * 0.32, 490);
  const cutoff = Math.min(Math.max(1, count / 2), 2.5);
  // Wrap the unused rear arc only while fully invisible; never jump a visible card.
  const fade = count <= 1 ? 1 : Math.max(0, Math.min(1, (cutoff - Math.abs(distance)) / 0.32));
  const opacity = (0.13 + 0.87 * depth) * fade;
  return {
    transform: `translateX(-50%) perspective(1000px) translate3d(${(sine * radius * (0.94 + 0.06 * depth)).toFixed(3)}px,${((1 - cosine) * (width < 640 ? 11 : 17)).toFixed(3)}px,0) rotateY(${(-sine * 18).toFixed(3)}deg) scale(${(0.56 + 0.44 * depth).toFixed(4)})`,
    opacity,
    filter: `brightness(${(0.49 + 0.51 * depth).toFixed(4)}) blur(${((1 - depth) * (width < 640 ? 0.6 : 1.2)).toFixed(3)}px)`,
    zIndex: String(Math.round(depth * 100)),
    distance,
  };
}
