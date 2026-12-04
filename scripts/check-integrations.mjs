import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

// Existing shell/hosting variables take precedence over the local file.
if (existsSync(".env.local")) loadEnvFile(".env.local");

const env = process.env;
const checks = [
  {
    name: "ListenBrainz history",
    required: [],
    url: () => `https://api.listenbrainz.org/1/user/${encodeURIComponent(env.LISTENBRAINZ_USERNAME || "reseller")}/listens?count=1`,
    validate: data => Array.isArray(data.payload?.listens),
    help: "Check LISTENBRAINZ_USERNAME and the public profile.",
  },
  {
    name: "Trakt",
    required: ["TRAKT_CLIENT_ID", "TRAKT_USERNAME"],
    url: () => `https://api.trakt.tv/users/${encodeURIComponent(env.TRAKT_USERNAME)}/history?limit=1`,
    headers: () => ({
      "Content-Type": "application/json", "trakt-api-version": "2",
      "trakt-api-key": env.TRAKT_CLIENT_ID,
      "User-Agent": "mariobarraza-personal-site/1.0",
    }),
    validate: Array.isArray,
    help: "403: invalid Client ID or unapproved app; check https://developer.trakt.tv/apps. 401: OAuth required for this account.",
  },
  {
    name: "TMDB artwork",
    required: ["TMDB_API_KEY"],
    url: () => "https://api.themoviedb.org/3/configuration?" + new URLSearchParams({ api_key: env.TMDB_API_KEY }),
    validate: data => Boolean(data.images?.secure_base_url),
    help: "Check TMDB_API_KEY in your TMDB account settings.",
  },
];

async function checkSpotify() {
  const { SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, SPOTIFY_REFRESH_TOKEN } = env;
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_CLIENT_SECRET || !SPOTIFY_REFRESH_TOKEN) {
    console.error("Spotify: set SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET, and SPOTIFY_REFRESH_TOKEN.");
    return false;
  }

  try {
    const auth = Buffer.from(`${SPOTIFY_CLIENT_ID}:${SPOTIFY_CLIENT_SECRET}`).toString("base64");
    const token = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "refresh_token", refresh_token: SPOTIFY_REFRESH_TOKEN }),
      signal: AbortSignal.timeout(10000),
    });
    if (!token.ok) {
      console.error(`Spotify: authorization failed (HTTP ${token.status}). Check credentials or reauthorize.`);
      return false;
    }

    const { access_token: accessToken } = await token.json();
    const endpoints = [
      ["Now Playing", "/me/player/currently-playing"],
      ["recent tracks", "/me/player/recently-played?limit=1"],
    ];
    const results = await Promise.all(endpoints.map(async ([name, path]) => {
      const response = await fetch(`https://api.spotify.com/v1${path}`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(10000),
      });
      if (response.ok) {
        console.log(`Spotify ${name}: OK (HTTP ${response.status})`);
      } else {
        const help = response.status >= 500
          ? "Spotify or an upstream gateway is temporarily unavailable."
          : response.status === 429
            ? "Spotify rate-limited the request. Try again later."
            : "Check Premium, app access, and scopes.";
        console.error(`Spotify ${name}: failed (HTTP ${response.status}). ${help}`);
      }
      return response.ok;
    }));
    return results.every(Boolean);
  } catch {
    console.error("Spotify: connection failed or timed out. Check connectivity and retry.");
    return false;
  }
}

let failed = !(await checkSpotify());
for (const check of checks) {
  const missing = check.required.filter(key => !env[key]?.trim());
  if (missing.length) {
    console.error(`${check.name}: missing ${missing.join(", ")}`);
    failed = true;
    continue;
  }
  try {
    const res = await fetch(check.url(), {
      headers: check.headers?.(), signal: AbortSignal.timeout(10000),
    });
    let data;
    try { data = await res.json(); } catch { /* Some errors return plain text. */ }
    if (!res.ok || !data || !check.validate(data)) {
      console.error(`${check.name}: failed (HTTP ${res.status}${data?.error ? `, API code ${data.error}` : ""}). ${check.help}`);
      failed = true;
    } else {
      console.log(`${check.name}: OK (HTTP ${res.status})`);
    }
  } catch {
    // Never print raw errors or request URLs: they can contain credentials.
    console.error(`${check.name}: connection failed or timed out. Check connectivity and retry.`);
    failed = true;
  }
}
process.exitCode = failed ? 1 : 0;
