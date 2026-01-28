export type CalendarEvent = {
  date: string;      // YYYY-MM-DD
  showId: string;
  showName: string;
  platform?: string;
  label: string;     // e.g., "S3E1", "Season 2 available"
};

export interface Event {
  date: string;
  label: string;
  showId: string;
  showName: string;
  airTime: string | null;
  season?: number;
	number?: number;
}

export interface SubscribedShow {
  id: string;
  tvmazeId: number;
  name: string;
  status: string;
  network?: string | null;
  platform?: string | null;
  imageUrl?: string | null;
}