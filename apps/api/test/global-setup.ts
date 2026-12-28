import { TEST_DATABASE_URL } from './database-url.ts';
import { prepareDatabase } from './prepare-database.ts';

export default async function setUp(): Promise<void> {
  await prepareDatabase(TEST_DATABASE_URL);
}
