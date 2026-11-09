import createClient from 'openapi-fetch';
import type { components, paths } from './schema';

// Same-origin: Vite proxies /api to the Go server in dev.
export const api = createClient<paths>({ baseUrl: '' });

export type Event = components['schemas']['Event'];
export type Show = components['schemas']['Show'];
export type Calendar = components['schemas']['Calendar'];
export type SearchResult = components['schemas']['SearchResult'];
