import { requireEnv, setUpRoles } from './admin'

await setUpRoles(requireEnv('ROOT_DATABASE_URL'), {
  app_admin: requireEnv('APP_ADMIN_PASSWORD'),
  app_user: requireEnv('APP_USER_PASSWORD'),
})
console.log('Role app_admin i app_user są gotowe. Konto root nie jest już potrzebne.')
