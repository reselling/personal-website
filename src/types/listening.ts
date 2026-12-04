export type ListeningEntry = {
  id: string;
  name: string;
  url: string;
  image: string;
  artist?: string;
  playcount?: number;
};

export type ListeningTrack = ListeningEntry & {
  artist: string;
  playedAt?: string;
};

export type ListeningSnapshot = {
  current: ListeningTrack | null;
  recent: ListeningTrack[] | null;
};
