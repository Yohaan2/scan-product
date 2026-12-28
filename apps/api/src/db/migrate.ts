import { runMigrations } from './run-migrations.ts';

const databaseUrl = process.env.DATABASE_URL;
if (databaseUrl === undefined || databaseUrl === '') throw new Error('DATABASE_URL is not set');

await runMigrations(databaseUrl);
console.log('Migrations are up to date');
