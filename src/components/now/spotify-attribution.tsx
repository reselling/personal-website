import Image from "next/image";

export function SpotifyAttribution() {
  return (
    <a href="https://open.spotify.com/" target="_blank" rel="noopener noreferrer" aria-label="Open Spotify" className="rounded-full bg-neutral-950 dark:bg-transparent">
      <Image
        src="https://storage.googleapis.com/pr-newsroom-wp/1/2023/05/Spotify_Primary_Logo_RGB_White.png"
        alt="Spotify"
        width={21}
        height={21}
        className="size-[21px]"
        unoptimized
      />
    </a>
  );
}
