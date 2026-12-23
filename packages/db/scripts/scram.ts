import { createHash, createHmac, pbkdf2Sync, randomBytes } from 'node:crypto'

const ITERATIONS = 4096

/** The form in which Postgres stores passwords (RFC 5803). It cannot be turned back into the password. */
export function scramVerifier(password: string): string {
  // Clients may normalize other characters differently, and then a correct password would not work.
  if (!/^[\x21-\x7e]+$/.test(password)) {
    throw new Error('APP_USER_PASSWORD może zawierać tylko litery bez polskich znaków, cyfry i symbole, bez spacji.')
  }
  const hmac = (key: Buffer, text: string) => createHmac('sha256', key).update(text).digest()
  const salt = randomBytes(16)
  const salted = pbkdf2Sync(password, salt, ITERATIONS, 32, 'sha256')
  const storedKey = createHash('sha256').update(hmac(salted, 'Client Key')).digest('base64')
  const serverKey = hmac(salted, 'Server Key').toString('base64')
  return `SCRAM-SHA-256$${ITERATIONS}:${salt.toString('base64')}$${storedKey}:${serverKey}`
}
