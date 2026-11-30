import { Metadata } from "next";
import { RankedListeningSection } from "@/components/now/ranked-listening-section";
import { getMonthlyListeningData } from "@/lib/lastfm";

export const metadata: Metadata = {
  title: "Listening Stats",
  description: "What I've been listening to this month.",
};

export const revalidate = 300;

export default async function ListeningStatsPage() {
  const data = await getMonthlyListeningData(50);

  const monthName = new Date().toLocaleString("default", { month: "long" });

  return (
    <div className="space-y-10">
      <div>
        <a href="/now" className="text-sm text-foreground/50 hover:text-foreground">
          ← Back to Now
        </a>
        <h1 className="text-3xl font-bold mt-2">Listening</h1>
        <p className="text-foreground/60 mt-1">{monthName} overview</p>
      </div>

      {!data && (
        <p role="status" className="text-sm text-foreground/50">
          Listening stats are temporarily unavailable. Please try again shortly.
        </p>
      )}

      {data && (
        <>
          <RankedListeningSection title="Top Artists" entries={data.topArtists} />
          <RankedListeningSection title="Top Tracks" entries={data.topTracks} />
        </>
      )}
    </div>
  );
}
