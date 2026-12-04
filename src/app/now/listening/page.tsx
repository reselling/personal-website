import { Metadata } from "next";
import { RankedListeningSection } from "@/components/now/ranked-listening-section";
import { getSpotifyTopItems } from "@/lib/spotify";
import { SpotifyAttribution } from "@/components/now/spotify-attribution";

export const metadata: Metadata = {
  title: "Listening Stats",
  description: "My top artists and tracks over the last four weeks on Spotify.",
};

export const revalidate = 300;

export default async function ListeningStatsPage() {
  const { topArtists, topTracks } = await getSpotifyTopItems();

  return (
    <div className="space-y-10">
      <div>
        <a href="/now" className="text-sm text-foreground/50 hover:text-foreground">
          ← Back to Now
        </a>
        <h1 className="text-3xl font-bold mt-2">Listening</h1>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
          <p className="text-foreground/60">Last 4 weeks</p>
          <SpotifyAttribution />
        </div>
      </div>

      <RankedListeningSection title="Top Artists" entries={topArtists} />
      <RankedListeningSection title="Top Tracks" entries={topTracks} />
    </div>
  );
}
