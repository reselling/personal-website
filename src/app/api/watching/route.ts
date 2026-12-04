import { getCurrentlyWatching } from "@/lib/trakt";

export async function GET() {
  return Response.json(await getCurrentlyWatching(), {
    headers: { "Cache-Control": "no-store" },
  });
}
