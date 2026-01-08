import { json } from '@sveltejs/kit';
import { prisma } from '$lib/server/db';

export async function POST({ request }) {
  const { showId } = await request.json();

  const user = await prisma.user.findFirst();
  if (!user) return json({ error: 'No user found' }, { status: 400 });

  await prisma.subscription.deleteMany({
    where: {
      userId: user.id,
      showId
    }
  });

  return json({ ok: true });
}
