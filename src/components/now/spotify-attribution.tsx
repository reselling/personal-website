import Image from "next/image";

export function SpotifyAttribution() {
  return (
    <a href="https://open.spotify.com/" target="_blank" rel="noopener noreferrer" aria-label="Open Spotify">
      <Image
        src="https://storage.googleapis.com/pr-newsroom-wp/1/2023/05/Spotify_Full_Logo_RGB_Green.png"
        alt="Spotify"
        width={84}
        height={28}
        className="h-auto w-[84px]"
        unoptimized
      />
    </a>
  );
}
