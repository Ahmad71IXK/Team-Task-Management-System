import db from '../data-source';
import { seedDemo } from './demo';

async function run() {
  if (process.env.NODE_ENV === 'production') throw new Error('Demo seeding is disabled in production.');
  await db.initialize();
  try {
    const created = await seedDemo(db, process.env.DEMO_PASSWORD ?? '');
    console.log(created ? 'Demo data created.' : 'Demo already seeded. No changes made.');
  } finally {
    await db.destroy();
  }
}

run().catch((error) => {
  console.error('Seed failed.', error.code ?? error.message);
  process.exitCode = 1;
});
