import 'dotenv/config';
import { join } from 'path';
import { DataSource } from 'typeorm';

/**
 * DataSource used by the TypeORM CLI (`npm run migration:generate|run|revert`).
 * The running app builds its own connection in AppModule from the same env vars.
 */
export default new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST ?? 'localhost',
  port: parseInt(process.env.DATABASE_PORT ?? '5432', 10),
  username: process.env.DATABASE_USER ?? 'postgres',
  password: process.env.DATABASE_PASSWORD ?? 'postgres',
  database: process.env.DATABASE_NAME ?? 'ai_resume_analyzer',
  entities: [join(__dirname, '..', 'modules', '**', '*.entity.{ts,js}')],
  migrations: [join(__dirname, '..', 'database', 'migrations', '*.{ts,js}')],
});
