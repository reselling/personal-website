"use client";

import { useId, useState } from "react";
import { MusicArtwork } from "@/components/now/music-artwork";
import type { ListeningEntry } from "@/types/listening";

const PAGE_SIZE = 10;

const arrowClassName =
  "grid size-11 place-items-center rounded-md text-foreground/70 enabled:cursor-pointer enabled:hover:bg-foreground/5 enabled:hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground disabled:text-foreground/25";

function PageChevron({ direction }: { direction: "left" | "right" }) {
  return (
    <svg
      aria-hidden="true"
      className="size-4"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={direction === "left" ? "m15 6-6 6 6 6" : "m9 6 6 6-6 6"} />
    </svg>
  );
}

export function RankedListeningSection({
  title,
  entries,
}: {
  title: "Top Artists" | "Top Tracks";
  entries: ListeningEntry[];
}) {
  const headingId = useId();
  const listId = useId();
  const [page, setPage] = useState(0);
  const pageCount = Math.ceil(entries.length / PAGE_SIZE);
  const currentPage = Math.min(page, Math.max(0, pageCount - 1));
  const start = currentPage * PAGE_SIZE;

  return (
    <section aria-labelledby={headingId} className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <h2 id={headingId} className="text-lg font-semibold">{title}</h2>
        {pageCount > 1 && (
          <nav aria-label={`${title} pagination`} className="flex items-center gap-1">
            <button
              type="button"
              aria-label={`Previous page of ${title.toLowerCase()}`}
              aria-controls={listId}
              className={arrowClassName}
              disabled={currentPage === 0}
              onClick={() => setPage(currentPage - 1)}
            >
              <PageChevron direction="left" />
            </button>
            <span role="status" className="whitespace-nowrap font-sans text-xs tabular-nums text-foreground/60">
              <span className="sr-only">{title}, page </span>
              {currentPage + 1} / {pageCount}
            </span>
            <button
              type="button"
              aria-label={`Next page of ${title.toLowerCase()}`}
              aria-controls={listId}
              className={arrowClassName}
              disabled={currentPage >= pageCount - 1}
              onClick={() => setPage(currentPage + 1)}
            >
              <PageChevron direction="right" />
            </button>
          </nav>
        )}
      </div>

      {entries.length > 0 ? (
        <ol id={listId} start={start + 1} role="list" className="space-y-2">
          {entries.slice(start, start + PAGE_SIZE).map((entry, i) => (
            <li key={entry.id}>
              <a
                href={entry.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3 group py-1"
              >
                <span className="text-sm text-foreground/40 w-6 shrink-0 text-right font-sans tabular-nums">
                  {start + i + 1}
                </span>
                <div aria-hidden="true" className="relative h-10 w-10 shrink-0 rounded overflow-hidden bg-foreground/5 sm:rounded-lg">
                  <MusicArtwork src={entry.image} alt="" sizes="40px" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate group-hover:underline" title={entry.name}>
                    {entry.name}
                  </p>
                  {entry.artist && (
                    <p className="text-xs text-foreground/50 truncate" title={entry.artist}>{entry.artist}</p>
                  )}
                </div>
                {entry.playcount !== undefined && (
                  <span className="shrink-0 text-xs text-foreground/40">
                    {entry.playcount} {entry.playcount === 1 ? "play" : "plays"}
                  </span>
                )}
              </a>
            </li>
          ))}
        </ol>
      ) : (
        <p className="text-sm text-foreground/50">No rankings for this period yet.</p>
      )}
    </section>
  );
}
