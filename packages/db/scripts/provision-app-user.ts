import { provisionAppUser, requireEnv } from './admin'

await provisionAppUser(requireEnv('MIGRATION_DATABASE_URL'), requireEnv('APP_USER_PASSWORD'))
console.log('Rola app_user może się zalogować.')
