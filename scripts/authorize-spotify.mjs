import { randomBytes } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { loadEnvFile } from "node:process";

const envFile = ".env.local";
if (existsSync(envFile)) loadEnvFile(envFile);

const { SPOTIFY_CLIENT_ID: clientId, SPOTIFY_CLIENT_SECRET: clientSecret } = process.env;
if (!clientId || !clientSecret) {
  console.error("Set SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET in .env.local first.");
  process.exit(1);
}

const host = "127.0.0.1";
const port = 8888;
const redirectUri = `http://${host}:${port}/callback`;
const state = randomBytes(32).toString("hex");
const authorizeUrl = "https://accounts.spotify.com/authorize?" + new URLSearchParams({
  client_id: clientId,
  response_type: "code",
  redirect_uri: redirectUri,
  scope: "user-read-currently-playing user-read-recently-played user-top-read",
  state,
});

let exchanging = false;
const server = createServer(async (request, response) => {
  const callback = new URL(request.url, redirectUri);
  if (request.method !== "GET" || callback.pathname !== "/callback") {
    response.writeHead(404).end();
    return;
  }

  const code = callback.searchParams.get("code");
  if (callback.searchParams.get("state") !== state || !code || exchanging) {
    response.writeHead(400).end("Spotify authorization was not completed. Check your terminal.");
    return;
  }

  exchanging = true;
  try {
    const result = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`,
        "Content-Type": "application/x-www-form-urlencoded",
      },
      body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: redirectUri }),
      signal: AbortSignal.timeout(10000),
    });
    if (!result.ok) throw new Error(`Spotify token exchange failed (HTTP ${result.status}).`);

    const { refresh_token: token } = await result.json();
    if (typeof token !== "string" || !token) throw new Error("Spotify returned no refresh token.");

    const existing = existsSync(envFile) ? readFileSync(envFile, "utf8") : "";
    const lines = existing.trimEnd().split(/\r?\n/).filter((line) => !/^\s*(?:export\s+)?SPOTIFY_REFRESH_TOKEN\s*=/.test(line));
    lines.push(`SPOTIFY_REFRESH_TOKEN=${JSON.stringify(token)}`);
    writeFileSync(envFile, lines.filter((line, i) => i > 0 || line !== "").join("\n") + "\n", { mode: 0o600 });
    response.writeHead(200, { "Cache-Control": "no-store" }).end("Spotify is connected. You can close this tab.");
    console.log("Saved SPOTIFY_REFRESH_TOKEN to .env.local. Copy it from that file into Vercel.");
  } catch {
    response.writeHead(502, { "Cache-Control": "no-store" }).end("Could not finish Spotify authorization.");
    console.error("Could not finish Spotify authorization. Check the app credentials, redirect URI, and network, then retry.");
    process.exitCode = 1;
  } finally {
    clearTimeout(timeout);
    server.close();
  }
});

const timeout = setTimeout(() => {
  console.error("Spotify authorization timed out. Run the script again to retry.");
  process.exitCode = 1;
  server.close();
}, 5 * 60 * 1000);

server.on("error", (error) => {
  clearTimeout(timeout);
  console.error(`Cannot start the local Spotify callback (${error.code}).`);
  process.exitCode = 1;
});
server.listen(port, host, () => {
  console.log(`Open this URL in your browser to authorize Spotify:\n${authorizeUrl}`);
});
