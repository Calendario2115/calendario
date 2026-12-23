import { migrateDatabase, requireEnv } from './admin'

await migrateDatabase(requireEnv('MIGRATION_DATABASE_URL'))
console.log('Migracje wykonane.')
