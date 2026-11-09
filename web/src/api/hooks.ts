import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { api } from './client';

/** Calendar data. `month` is any date in the wanted month; omit for the current one. */
export function useCalendar(month?: string) {
	return useQuery({
		queryKey: ['calendar', month ?? 'current'],
		queryFn: async ({ signal }) => {
			const { data, error } = await api.GET('/api/calendar', {
				params: { query: { month } },
				signal
			});
			if (error) throw new Error(error.error);
			return data;
		},
		// Keep showing the old month while the next one loads.
		placeholderData: keepPreviousData
	});
}
