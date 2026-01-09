import { PrismaClient } from '../src/lib/generated/prisma/client.ts';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg({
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
