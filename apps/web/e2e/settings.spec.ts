import { createClient } from '@supabase/supabase-js'
import { expect, type Page, test as base } from '@playwright/test'
import { localSupabase, OUTAGE_PORT } from './local-supabase'

const supabase = localSupabase()
const PASSWORD = 'test-password-123'

/** Every test gets its own account, so tests do not depend on each other. */
const test = base.extend<{ email: string }>({
  email: async ({}, provide) => {
    const admin = createClient(supabase.url, supabase.secretKey, { auth: { persistSession: false } }).auth.admin
    const email = `${crypto.randomUUID()}@example.com`
    const { data, error } = await admin.createUser({ email, password: PASSWORD, email_confirm: true })
    if (error) throw error
    await provide(email)
    await admin.deleteUser(data.user.id)
  },
})

async function signIn(page: Page, email: string, password = PASSWORD, origin = '') {
  await page.goto(`${origin}/logowanie`)
  await page.getByLabel('E-mail').fill(email)
  await page.getByLabel('Hasło').fill(password)
  await page.getByRole('button', { name: 'Zaloguj się' }).click()
}

const rate = (page: Page) => page.getByLabel('Domyślna stawka (zł/h)')
const save = (page: Page) => page.getByRole('button', { name: 'Zapisz' }).click()

test('settings require signing in', async ({ page }) => {
  await page.goto('/ustawienia')
  await expect(page).toHaveURL('/logowanie')
})

test('a wrong password is explained', async ({ page, email }) => {
  await signIn(page, email, 'wrong-password')
  await expect(page.getByText('Nieprawidłowy e-mail lub hasło')).toBeVisible()
  await expect(page.getByLabel('E-mail')).toHaveValue(email)
})

test('a changed rate is remembered', async ({ page, email }) => {
  await signIn(page, email)
  await expect(page).toHaveURL('/ustawienia')
  await expect(rate(page)).toHaveValue('80,00')

  await rate(page).fill('100,50')
  await save(page)
  await expect(page.getByText('Zapisano')).toBeVisible()
  await page.reload()
  await expect(rate(page)).toHaveValue('100,50')
})

test('an invalid rate is explained and not saved', async ({ page, email }) => {
  await signIn(page, email)
  await rate(page).fill('abc')
  await save(page)
  await expect(page.getByText('Podaj kwotę, np. 80 lub 80,50')).toBeVisible()
  await page.reload()
  await expect(rate(page)).toHaveValue('80,00')
})

test('saving after the session is gone leads to signing in', async ({ page, email }) => {
  await signIn(page, email)
  await rate(page).fill('90')
  await page.context().clearCookies()
  await save(page)
  await expect(page).toHaveURL('/logowanie')
})

test('signing out ends the session', async ({ page, email }) => {
  await signIn(page, email)
  await page.getByRole('button', { name: 'Wyloguj się' }).click()
  await expect(page).toHaveURL('/logowanie')
  await page.goto('/ustawienia')
  await expect(page).toHaveURL('/logowanie')
})

test('an unavailable database is explained in Polish', async ({ page, email }) => {
  await signIn(page, email, PASSWORD, `http://localhost:${OUTAGE_PORT}`)
  await expect(page.getByRole('heading', { name: 'Coś poszło nie tak' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Spróbuj ponownie' })).toBeVisible()
})

test('nothing is wider than the phone', async ({ page, email }) => {
  await signIn(page, email)
  await expect(rate(page)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390)
})

test('strangers cannot create an account through the public API', async () => {
  const { error } = await createClient(supabase.url, supabase.publishableKey).auth.signUp({
    email: `${crypto.randomUUID()}@example.com`,
    password: PASSWORD,
  })
  expect(error?.code).toBe('signup_disabled')
})

test('pages are protected by security headers and still work under them', async ({ page, email }) => {
  const problems: string[] = []
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()))
  page.on('pageerror', (error) => problems.push(error.message))

  const response = await page.goto('/logowanie')
  const headers = response?.headers() ?? {}
  const policy = headers['content-security-policy'] ?? ''
  expect(policy).toContain("frame-ancestors 'none'")
  expect(policy).toMatch(/script-src 'self' 'nonce-[^']+'/)
  expect(/script-src[^;]*/.exec(policy)?.[0]).not.toContain('unsafe')
  expect(headers).toMatchObject({
    'x-content-type-options': 'nosniff',
    'x-frame-options': 'DENY',
    'referrer-policy': 'same-origin',
    'strict-transport-security': 'max-age=63072000; includeSubDomains',
  })

  await signIn(page, email)
  await rate(page).fill('95')
  await save(page)
  await expect(page.getByText('Zapisano')).toBeVisible()
  expect(problems).toEqual([])
})

test('every response gets a new nonce', async ({ request }) => {
  const read = async () => (await request.get('/logowanie')).headers()['content-security-policy']
  expect(await read()).not.toBe(await read())
})

test('a password shorter than 12 characters is refused', async ({ email }) => {
  const { auth } = createClient(supabase.url, supabase.publishableKey, { auth: { persistSession: false } })
  await auth.signInWithPassword({ email, password: PASSWORD })
  const { error } = await auth.updateUser({ password: '11-letters!' })
  expect(error?.code).toBe('weak_password')
})
