export const PRODUCT_SIZE_OPTIONS = [
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "XXXL",
  "28",
  "30",
  "32",
  "34",
  "36",
  "38",
  "40",
  "42",
] as const;

export function parseProductSizes(value: unknown): string[] {
  let sizes: unknown = value;
  if (typeof value === "string") {
    try {
      sizes = JSON.parse(value);
    } catch {
      return [];
    }
  }
  if (!Array.isArray(sizes)) return [];

  const selected = new Set(sizes.filter((size): size is string => typeof size === "string"));
  return PRODUCT_SIZE_OPTIONS.filter((size) => selected.has(size));
}
