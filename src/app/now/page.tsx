import { Metadata } from "next";
import { getSpotifyRecentTracks } from "@/lib/spotify";
import { getRecentlyWatched, getCurrentlyWatching } from "@/lib/trakt";
import { getCurrentlyReading } from "@/lib/hardcover";
import { ListeningSection } from "@/components/now/listening-section";
import { WatchingSection } from "@/components/now/watching-section";
import { ReadingSection } from "@/components/now/reading-section";

export const metadata: Metadata = {
  title: "Now",
  description: "What I'm currently into.",
};

export const revalidate = 60;

export default async function NowPage() {
  const [tracks, watched, reading, watching] = await Promise.all([
    getSpotifyRecentTracks(),
    getRecentlyWatched(5),
    getCurrentlyReading(),
    getCurrentlyWatching(),
  ]);

  return (
    <div className="space-y-12">
      <div>
        <h1 className="text-3xl font-bold">Now</h1>
        <p className="text-foreground/60 mt-2">
          What I&apos;m currently listening to, watching, and reading.
          Automatically updates throughout the day.
        </p>
      </div>

      <ListeningSection initialTracks={tracks} />
      <WatchingSection items={watched} currentlyWatching={watching} />
      <ReadingSection books={reading} />
    </div>
  );
}
