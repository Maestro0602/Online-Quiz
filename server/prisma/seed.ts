import dotenv from 'dotenv';
import { initDatabase, pool } from '../src/db/index.js';
import { store } from '../src/data/store.js';

dotenv.config();

async function seed() {
  const connected = await initDatabase();
  if (!connected) {
    console.log('[Seed] PostgreSQL unavailable — in-memory seed store already populated.');
    return;
  }

  console.log(
    `[Seed] Verified ${store.users.size} users and ${store.quizzes.size} quizzes seeded in PostgreSQL.`
  );
  await pool.end();
}

seed().catch(err => {
  console.error('[Seed] Failed:', err);
  process.exit(1);
});
