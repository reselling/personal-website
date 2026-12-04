import type { ListeningEntry } from "@/types/listening";

const calendar = new Intl.DateTimeFormat("en-CA", {
  timeZone: "America/Chicago",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const PAGE_SIZE = 250;
const LAST_FM_MUSIC = "https://www.last.fm/music";

type Listen = {
  listened_at: number;
  track_metadata: {
    track_name: string;
    artist_name: string;
    additional_info?: { artist_names?: string[] };
    mbid_mapping?: {
      artists?: { artist_credit_name: string }[];
      caa_release_mbid?: string;
      caa_id?: number;
    };
  };
};

type RankedEntry = ListeningEntry & { playcount: number };

export function getListeningMonth(now = new Date()) {
  const today = calendar.format(now);
  const firstDay = `${today.slice(0, 7)}-01`;
  const name = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Chicago",
    month: "long",
  }).format(now);

  // Chicago's month boundary is always within the first UTC day. Request
  // that full day and use the local calendar for the exact cutoff.
  return {
    name,
    firstDay,
    today,
    from: Math.floor(Date.parse(firstDay) / 1000),
    to: Math.floor(now.getTime() / 1000),
  };
}

function countPlay(byId: Map<string, RankedEntry>, entry: ListeningEntry) {
  const item = byId.get(entry.id);
  if (item) {
    item.playcount++;
    item.image ||= entry.image;
  } else {
    byId.set(entry.id, { ...entry, playcount: 1 });
  }
}

function nameKey(name: string) {
  return name.normalize("NFC").toLowerCase();
}

function getArtwork(mapping: Listen["track_metadata"]["mbid_mapping"]) {
  if (!mapping?.caa_release_mbid || !mapping.caa_id) return "";
  return `https://coverartarchive.org/release/${encodeURIComponent(mapping.caa_release_mbid)}/${mapping.caa_id}-250.jpg`;
}

function lastFmSlug(name: string) {
  return encodeURIComponent(name).replaceAll("%20", "+");
}

export async function getListenBrainzMonthlyRankings(month: ReturnType<typeof getListeningMonth>) {
  const username = process.env.LISTENBRAINZ_USERNAME || "reseller";
  const endpoint = `https://api.listenbrainz.org/1/user/${encodeURIComponent(username)}/listens`;
  const artists = new Map<string, RankedEntry>();
  const tracks = new Map<string, RankedEntry>();
  const seen = new Set<string>();
  let cursor = month.to + 1;

  try {
    while (cursor > month.from) {
      const params = new URLSearchParams({ count: String(PAGE_SIZE), max_ts: String(cursor) });
      const response = await fetch(`${endpoint}?${params}`, {
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) {
        console.error(`ListenBrainz history returned HTTP ${response.status}.`);
        return null;
      }

      const data = await response.json() as { payload?: { listens?: Listen[] } };
      const listens = data.payload?.listens;
      if (!Array.isArray(listens)) return null;
      if (!listens.length) break;

      const oldest = listens.at(-1)?.listened_at;
      if (oldest === undefined || !Number.isSafeInteger(oldest) || oldest >= cursor) return null;

      for (const { listened_at: timestamp, track_metadata: metadata } of listens) {
        if (!Number.isSafeInteger(timestamp) || timestamp < month.from || timestamp > month.to) continue;

        const day = calendar.format(new Date(timestamp * 1000));
        if (day < month.firstDay || day > month.today) continue;

        const artist = (
          metadata.additional_info?.artist_names?.[0] ||
          metadata.mbid_mapping?.artists?.[0]?.artist_credit_name ||
          metadata.artist_name
        )?.trim();
        const name = metadata.track_name?.trim();
        if (!artist || !name) continue;

        const artistId = nameKey(artist);
        const trackId = JSON.stringify([artistId, nameKey(name)]);
        const playId = `${timestamp}:${trackId}`;
        if (seen.has(playId)) continue;
        seen.add(playId);

        const image = getArtwork(metadata.mbid_mapping);
        const artistUrl = `${LAST_FM_MUSIC}/${lastFmSlug(artist)}`;
        countPlay(artists, { id: artistId, name: artist, image, url: artistUrl });
        countPlay(tracks, {
          id: trackId,
          name,
          artist: metadata.artist_name || artist,
          image,
          url: `${artistUrl}/_/${lastFmSlug(name)}`,
        });
      }

      if (listens.length < PAGE_SIZE || oldest < month.from) break;
      cursor = oldest;
    }

    const rank = (entries: Map<string, RankedEntry>) =>
      [...entries.values()].sort((a, b) => b.playcount - a.playcount).slice(0, 50);

    return { topArtists: rank(artists), topTracks: rank(tracks) };
  } catch {
    console.error("ListenBrainz history request failed or timed out.");
    return null;
  }
}
