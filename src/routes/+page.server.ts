import { prisma } from '$lib/server/db';
import { episodesToCalendarEvents } from '$lib/utils';
import type { CalendarEvent } from '$lib/types';

export async function load() {
  // 1️⃣ Load user and subscriptions
  const user = await prisma.user.findUnique({
    where: { id: 'test-user' },
    include: {
      subscriptions: {
        include: {
          show: {
            include: { episodes: true },
          },
        },
      },
    },
  });

  if (!user) return { eventsByDate: {} };

  let eventsByDate: Record<string, CalendarEvent[]> = {};

  // 2️⃣ Flatten episodes from all subscribed shows
  for (const sub of user.subscriptions) {
    const show = sub.show;
    eventsByDate = episodesToCalendarEvents(show.name, show.episodes)
  }

  return {
    currentMonth: new Date().toISOString().slice(0, 7), // YYYY-MM
    eventsByDate,
    subscribedShows: user.subscriptions.map((s) => s.show),
  };
}
