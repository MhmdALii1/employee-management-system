import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";

// Photos are saved in data/uploads (or UPLOADS_DIR) and served by the /uploads/:file route.
// The data folder is in .gitignore, so uploaded photos are never committed.
export const UPLOADS_DIR = path.resolve(process.env.UPLOADS_DIR ?? "data/uploads");
export const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

// Allowed types, with the bytes each file type starts with. The file's own bytes are checked,
// not only the type the browser reports.
const IMAGE_TYPES: Record<string, { ext: string; matches: (b: Buffer) => boolean }> = {
  "image/jpeg": { ext: "jpg", matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  "image/png": { ext: "png", matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  "image/webp": { ext: "webp", matches: (b) => b.subarray(0, 4).toString() === "RIFF" && b.subarray(8, 12).toString() === "WEBP" },
  "image/gif": { ext: "gif", matches: (b) => b.subarray(0, 4).toString() === "GIF8" },
};

export const CONTENT_TYPES: Record<string, string> = Object.fromEntries(
  Object.entries(IMAGE_TYPES).map(([type, { ext }]) => [ext, type])
);

// Only names this app created: a random id and a known extension. Blocks paths like "../".
export const PHOTO_NAME = /^[a-f0-9-]{36}\.(jpg|png|webp|gif)$/;

export type PhotoResult = { path: string | null; error?: string };

// Returns the saved photo's URL, null when no file was chosen, or an error message.
export async function savePhoto(value: FormDataEntryValue | null): Promise<PhotoResult> {
  if (!value || typeof value === "string" || value.size === 0) return { path: null };
  if (value.size > MAX_PHOTO_BYTES) return { path: null, error: "Photo must be 2 MB or smaller." };

  const type = IMAGE_TYPES[value.type];
  const bytes = Buffer.from(await value.arrayBuffer());
  if (!type || !type.matches(bytes)) {
    return { path: null, error: "Photo must be a JPEG, PNG, WebP or GIF image." };
  }

  const name = `${randomUUID()}.${type.ext}`;
  await fs.mkdir(UPLOADS_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOADS_DIR, name), bytes);
  return { path: `/uploads/${name}` };
}

// Removes a photo this app saved earlier, for example after it was replaced.
export async function deletePhoto(photoPath: string | null | undefined) {
  const name = photoPath?.replace(/^\/uploads\//, "");
  if (!name || !PHOTO_NAME.test(name)) return;
  await fs.rm(path.join(UPLOADS_DIR, name), { force: true });
}

// Refuses a request that is far too big to be a form with a 2 MB photo, before its body is read.
// Files a little over the limit are read and get the normal size message from savePhoto.
const MAX_BODY_BYTES = 10 * 1024 * 1024;

export function bodyTooLarge(request: Request) {
  return Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES;
}
