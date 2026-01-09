import { PrismaClient } from '../src/lib/generated/prisma/client.ts';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';

const adapter = new PrismaBetterSqlite3({
  url: process.env.DATABASE_URL,
});

const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Seeding database...');

  await prisma.user.upsert({
    where: { id: 'linds' },
    update: {},
    create: {
      id: 'linds',
      name: 'Lindsey Higginbotham',
      timezone: 'America/New_York',
    },
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
