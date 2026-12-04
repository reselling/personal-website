## Want to recreate?


Clone repo.
```bash
git clone https://github.com/reselling/personal-website
```

Navigate to where its stored (Recommend using VS Code)

Update your environment variables with your own API info.

Run development server in terminal.

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) w/in your browser. 

Created with [Next.js](https://nextjs.org) and hosted with Vercel.

## Spotify listening setup

1. Create an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard)
   using your Spotify Premium account. Select Web API and register
   `http://127.0.0.1:8888/callback` as the redirect URI.
2. Add `SPOTIFY_CLIENT_ID` and `SPOTIFY_CLIENT_SECRET` to `.env.local`.
3. Run `node scripts/authorize-spotify.mjs` in your regular Terminal. Open the
   authorization URL it prints and sign in with the account whose activity you
   want to show publicly. The script writes `SPOTIFY_REFRESH_TOKEN` to `.env.local`.
4. Add those three variables to the Vercel Production environment and deploy.
   Keep the credentials server-side and keep `.env.local` out of Git.
   Run the authorization script again and replace the Vercel refresh token
   when it expires after six months.

The Now page checks for playback every 15 seconds while visible. Spotify can
take longer to publish newly completed plays. The Listening page uses Spotify's
short-term rankings, which cover approximately the last four weeks. Spotify
orders these by affinity and does not return play counts.
