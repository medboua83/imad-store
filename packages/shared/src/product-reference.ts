/** Product identity is separate from a variant SKU and never follows a renamed slug. */
export function canonicalProductReference(input: string): string | null {
  const value = input
    .normalize("NFKC")
    .replace(/[٠-٩۰-۹]/g, (c) => String(c.charCodeAt(0) - (c <= "٩" ? 0x660 : 0x6f0)))
    .trim();
  const match = /^p[\s-]?(\d{1,19})$/i.exec(value);
  if (!match) return null;
  const n = BigInt(match[1]);
  return n > 0n && n <= 9223372036854775807n ? "P-" + n.toString().padStart(6, "0") : null;
}
