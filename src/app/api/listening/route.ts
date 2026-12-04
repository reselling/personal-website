import { getSpotifyNowPlaying, getSpotifyRecentTracks } from "@/lib/spotify";
import type { ListeningSnapshot } from "@/types/listening";

export async function GET() {
  const [current, recent] = await Promise.all([
    getSpotifyNowPlaying(),
    getSpotifyRecentTracks(),
  ]);

  return Response.json({ current, recent } satisfies ListeningSnapshot, {
    headers: {
      "Cache-Control": "public, max-age=0, s-maxage=10",
    },
  });
}
