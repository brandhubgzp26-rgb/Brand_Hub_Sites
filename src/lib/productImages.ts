export const FALLBACK_PRODUCT_IMAGE = "/images/projects/WhatsApp Image 2026-04-17 at 12.17.27 PM.jpeg";

function parseImageList(value: unknown): string[] {
  if (Array.isArray(value)) return value.filter((image): image is string => typeof image === "string" && image.length > 0);
  if (typeof value !== "string") return [];
  try {
    const parsed: unknown = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.filter((image): image is string => typeof image === "string" && image.length > 0) : [];
  } catch {
    return [];
  }
}

export function getProductGalleryImages(primaryImage: unknown, images: unknown): string[] {
  const primary = typeof primaryImage === "string" ? primaryImage : "";
  const gallery = [...new Set([primary, ...parseImageList(images)].filter(Boolean))];
  return gallery.length ? gallery : [FALLBACK_PRODUCT_IMAGE];
}
