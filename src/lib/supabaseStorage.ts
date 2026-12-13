import { randomUUID } from "node:crypto";

const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || "";
const STORAGE_URL = process.env.SUPABASE_URL?.replace(/\/+$/, "") || "";
const STORAGE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || "";

export function isSupabaseStorageConfigured() {
  return Boolean(STORAGE_URL && STORAGE_KEY && STORAGE_BUCKET);
}

export async function uploadToSupabaseStorage(
  file: File,
  folder: string,
  options?: { allowedTypes?: string[]; maxSize?: number },
) {
  if (!isSupabaseStorageConfigured()) {
    throw new Error("Supabase Storage is not configured.");
  }

  if (options?.allowedTypes && !options.allowedTypes.includes(file.type)) {
    throw new Error("File type is not allowed.");
  }

  if (options?.maxSize && file.size > options.maxSize) {
    throw new Error(`File must be under ${Math.floor(options.maxSize / (1024 * 1024))}MB.`);
  }

  const extension = file.name.split(".").pop()?.toLowerCase().replace(/[^a-z0-9]/g, "") || "jpg";
  const safeFolder = folder.split("/").map((part) => part.replace(/[^a-zA-Z0-9_-]/g, "")).filter(Boolean).join("/");
  const objectPath = `${safeFolder}/${Date.now()}-${randomUUID()}.${extension}`;
  const encodedPath = objectPath.split("/").map(encodeURIComponent).join("/");
  const encodedBucket = encodeURIComponent(STORAGE_BUCKET);
  const response = await fetch(
    `${STORAGE_URL}/storage/v1/object/${encodedBucket}/${encodedPath}`,
    {
      method: "POST",
      headers: {
        apikey: STORAGE_KEY,
        Authorization: `Bearer ${STORAGE_KEY}`,
        "Content-Type": file.type,
        "Cache-Control": "public, max-age=31536000, immutable",
        "x-upsert": "false",
      },
      body: Buffer.from(await file.arrayBuffer()),
    },
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Supabase Storage upload failed (${response.status}): ${errorText.slice(0, 300)}`);
  }

  return `${STORAGE_URL}/storage/v1/object/public/${encodedBucket}/${encodedPath}`;
}
