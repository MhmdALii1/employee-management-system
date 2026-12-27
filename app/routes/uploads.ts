import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { CONTENT_TYPES, PHOTO_NAME, UPLOADS_DIR } from "~/lib/photos.server";
import type { Route } from "./+types/uploads";

const notFound = () => new Response("Not found", { status: 404 });

// Sends back an employee photo. Only file names this app created are accepted.
export async function loader({ params }: Route.LoaderArgs) {
  const name = params.file;
  if (!PHOTO_NAME.test(name)) return notFound();

  try {
    const bytes = await readFile(join(UPLOADS_DIR, name));
    return new Response(bytes, {
      headers: {
        "Content-Type": CONTENT_TYPES[name.slice(name.lastIndexOf(".") + 1)],
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "private, max-age=3600",
      },
    });
  } catch {
    return notFound();
  }
}
