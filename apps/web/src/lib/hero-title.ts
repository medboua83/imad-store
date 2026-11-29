/** A compact display label; the catalogue name and product identity stay intact. */
export function heroDisplayName(name: string) {
  const clean = name
    .replace(/\p{Extended_Pictographic}|\p{Emoji_Presentation}|\uFE0F|\u200D|\u20E3/gu, "")
    .replace(/\s+/gu, " ")
    .trim();
  return clean.split(/\s+[-–—|·]\s+/u)[0]?.trim() || name;
}
