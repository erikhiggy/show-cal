export type CalendarEvent = {
  date: string;      // YYYY-MM-DD
  showId: string;
  showName: string;
  platform?: string;
  label: string;     // e.g., "S3E1", "Season 2 available"
};