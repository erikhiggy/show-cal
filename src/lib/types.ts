export type CalendarEvent = {
	date: string;
	showId: string;
	showName: string;
	platform?: string;
	label: string;
};

export interface Event {
	date: string;
	label: string;
	showId: string;
	showName: string;
	airTime: string | null;
	runtime?: number | null;
	season?: number;
	number?: number;
	imageUrl?: string | null;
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

export interface SearchResult {
	tvmazeId: number;
	name: string;
	image: string | null;
	network: string;
	status: string;
	premiered: string | null;
}
