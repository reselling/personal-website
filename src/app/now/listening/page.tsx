import { Metadata } from "next";
import { RankedListeningSection } from "@/components/now/ranked-listening-section";
import { SpotifyAttribution } from "@/components/now/spotify-attribution";
import { getListenBrainzMonthlyRankings, getListeningMonth } from "@/lib/listenbrainz";

export const metadata: Metadata = {
  title: "Listening Stats",
  description: "My most-played artists and tracks this calendar month.",
};

export const revalidate = 300;

export default async function ListeningStatsPage() {
  const month = getListeningMonth();
  const rankings = await getListenBrainzMonthlyRankings(month);

  return (
    <div className="space-y-10">
      <div>
        <a href="/now" className="text-sm text-foreground/50 hover:text-foreground">
          ← Back to Now
        </a>
        <h1 className="text-3xl font-bold mt-2">Listening</h1>
        <p className="mt-1 text-foreground/60">{month.name} overview</p>
      </div>

      {rankings ? (
        <>
          <RankedListeningSection title="Top Artists" entries={rankings.topArtists} />
          <RankedListeningSection title="Top Tracks" entries={rankings.topTracks} />
        </>
      ) : (
        <p className="text-sm text-foreground/50">
          Monthly charts are temporarily unavailable.
        </p>
      )}

      <div className="flex justify-end">
        <SpotifyAttribution />
      </div>
    </div>
  );
}
