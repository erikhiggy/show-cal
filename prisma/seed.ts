import { PrismaClient } from '../src/lib/generated/prisma/client.ts';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL || 'file:./dev.db',
});

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding database...');

  const user = await prisma.user.upsert({
    where: { id: 'test-user' },
    update: {},
    create: {
      id: 'test-user',
      name: 'Lindsey Higginbotham',
      timezone: 'America/New_York',
    },
  });

  const show = await prisma.show.upsert({
    where: { tvmazeId: 1 },
    update: {},
    create: {
      tvmazeId: 1,
      name: 'The Bear',
      status: 'Running',
      platform: 'Hulu',
      network: 'FX',
      imageUrl: 'https://static.tvmaze.com/uploads/images/medium_portrait/414/1035293.jpg',
    },
  });

  await prisma.subscription.upsert({
    where: {
      userId_showId: {
        userId: user.id,
        showId: show.id,
      },
    },
    update: {},
    create: {
      userId: user.id,
      showId: show.id,
      includeSpecials: false,
      releaseView: 'episodes',
    },
  });

  const episodes = [
    {
      tvmazeId: 101,
      showId: show.id,
      season: 3,
      number: 1,
      title: 'Episode 1',
      airDate: '2026-01-08',
      isSpecial: false,
    },
    {
      tvmazeId: 102,
      showId: show.id,
      season: 3,
      number: 2,
      title: 'Episode 2',
      airDate: '2026-01-15',
      isSpecial: false,
    },
    {
      tvmazeId: 103,
      showId: show.id,
      season: 3,
      number: 3,
      title: 'Episode 3',
      airDate: '2026-01-22',
      isSpecial: false,
    },
  ];

  for (const ep of episodes) {
    await prisma.episode.upsert({
      where: { tvmazeId: ep.tvmazeId },
      update: {},
      create: ep,
    });
  }

  console.log('✅ Seeding complete!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
