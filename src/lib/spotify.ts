import type { ListeningEntry, ListeningTrack } from "@/types/listening";

const SPOTIFY_API = "https://api.spotify.com/v1";
const TOKEN_URL = "https://accounts.spotify.com/api/token";
const TIMEOUT_MS = 5000;

type SpotifyItem = {
  id: string | null;
  name: string;
  external_urls?: { spotify?: string };
  images?: { url: string }[];
};

type SpotifyTrack = SpotifyItem & {
  artists?: { name: string }[];
  album?: { images?: { url: string }[] };
  is_local?: boolean;
};

let accessToken: { value: string; expiresAt: number } | undefined;
let pendingToken: Promise<string> | undefined;

async function refreshAccessToken() {
  const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN } = process.env;
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET || !SPOTIFY_REFRESH_TOKEN) {
    throw new Error("Spotify credentials are missing.");
  }
  const credentials = Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString("base64");
  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      Authorization: `Basic ${credentials}`,
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: SPOTIFY_REFRESH_TOKEN,
    }),
    cache: "no-store",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  if (!response.ok) throw new Error(`Spotify token request returned ${response.status}`);

  const token = await response.json() as { access_token: string; expires_in: number };
  accessToken = {
    value: token.access_token,
    expiresAt: Date.now() + (token.expires_in - 60) * 1000,
  };
  return accessToken.value;
}

function getAccessToken() {
  if (accessToken && accessToken.expiresAt > Date.now()) {
    return Promise.resolve(accessToken.value);
  }

  pendingToken ??= refreshAccessToken().finally(() => {
    pendingToken = undefined;
  });
  return pendingToken;
}

async function spotifyGet<T>(path: string, revalidate: number): Promise<T | null> {
  if (!process.env.SPOTIFY_CLIENT_ID || !process.env.SPOTIFY_CLIENT_SECRET || !process.env.SPOTIFY_REFRESH_TOKEN) {
    return null;
  }

  try {
    const token = await getAccessToken();
    const response = await fetch(`${SPOTIFY_API}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      next: { revalidate },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    if (response.status === 204) return null;
    if (!response.ok) {
      if (response.status === 401 && accessToken?.value === token) accessToken = undefined;
      throw new Error(`Spotify ${path.split("?")[0]} returned ${response.status}`);
    }

    return await response.json() as T;
  } catch (error) {
    console.error(error instanceof Error ? error.message : "Spotify request failed.");
    return null;
  }
}

function toEntry(item: SpotifyItem): ListeningEntry | null {
  const url = item.external_urls?.spotify;
  if (!item.id || !url) return null;

  return { id: item.id, name: item.name, url, image: item.images?.[0]?.url ?? "" };
}

function toTrack(track: SpotifyTrack): ListeningTrack | null {
  const entry = toEntry(track);
  if (!entry || track.is_local) return null;

  return {
    ...entry,
    artist: track.artists?.map(({ name }) => name).join(", ") ?? "",
    image: track.album?.images?.[0]?.url ?? "",
  };
}

export async function getSpotifyNowPlaying() {
  const playback = await spotifyGet<{
    is_playing: boolean;
    currently_playing_type: string;
    item: SpotifyTrack | null;
  }>("/me/player/currently-playing", 0);

  if (!playback?.is_playing || playback.currently_playing_type !== "track" || !playback.item) {
    return null;
  }
  return toTrack(playback.item);
}

export async function getSpotifyRecentTracks() {
  const data = await spotifyGet<{
    items: { track: SpotifyTrack; played_at: string }[];
  }>("/me/player/recently-played?limit=10", 30);

  return data?.items.flatMap(({ track, played_at }) => {
    const entry = toTrack(track);
    return entry ? [{ ...entry, playedAt: played_at }] : [];
  }).slice(0, 5) ?? null;
}

export async function getSpotifyTopItems() {
  const params = "time_range=short_term&limit=50";
  const [artists, tracks] = await Promise.all([
    spotifyGet<{ items: SpotifyItem[] }>(`/me/top/artists?${params}`, 300),
    spotifyGet<{ items: SpotifyTrack[] }>(`/me/top/tracks?${params}`, 300),
  ]);

  return {
    topArtists: artists?.items.map(toEntry).filter((item) => item !== null) ?? null,
    topTracks: tracks?.items.map(toTrack).filter((item) => item !== null) ?? null,
  };
}
