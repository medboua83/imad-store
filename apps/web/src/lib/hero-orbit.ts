/** Three visible positions on a circular track. Perspective never crops an outer card. */
export function orbitPose(angle: number, width: number, cardWidth: number) {
  const radians = (angle * Math.PI) / 180;
  const cosine = Math.cos(radians),
    sine = Math.sin(radians);
  const depth = Math.min(100, width * 0.12);
  const scale = 0.88 + (0.12 * (cosine + 1)) / 2;
  const projection = 1200 / (1200 - (cosine - 1) * depth);
  const edge = Math.min(40, width * 0.025 + 10);
  const edgeRadius =
    (width / 2 - edge - (cardWidth * 0.91 * (1200 / (1200 + depth * 1.5))) / 2) /
    (0.8660254 * (1200 / (1200 + depth * 1.5)));
  // Keep neighbouring frames together instead of spreading them across empty space.
  const compactRadius = (cardWidth * 0.88) / (0.8660254 * (1200 / (1200 + depth * 1.5)));
  const radius = Math.min(edgeRadius, compactRadius);
  // Bound each frame, including the widest point between the resting positions.
  const x =
    Math.sign(sine) *
    Math.min(
      Math.abs(sine * radius),
      Math.max(0, (width / 2 - edge) / projection - (cardWidth * scale) / 2),
    );
  return {
    transform: `translateX(-50%) perspective(1200px) translate3d(${x.toFixed(3)}px,${((1 - cosine) * Math.min(34, width * 0.06)).toFixed(3)}px,${((cosine - 1) * depth).toFixed(3)}px) rotateY(${(-sine * 10).toFixed(3)}deg) scale(${scale.toFixed(4)})`,
    zIndex: String(Math.round(20 + cosine * 10)),
  };
}

export function orbitFrames(
  slot: number,
  direction: number,
  width: number,
  cardWidth: number,
  fromCardWidth?: number,
) {
  return Array.from({ length: 41 }, (_, frame) => ({
    ...orbitPose(
      (slot + direction * (1 - frame / 40)) * 120,
      width,
      fromCardWidth === undefined
        ? cardWidth
        : fromCardWidth + ((cardWidth - fromCardWidth) * frame) / 40,
    ),
    ...(fromCardWidth === undefined
      ? {}
      : { width: `${fromCardWidth + ((cardWidth - fromCardWidth) * frame) / 40}px` }),
    offset: frame / 40,
  }));
}
