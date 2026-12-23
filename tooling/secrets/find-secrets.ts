export interface Finding {
  kind: string
  line: number
}

const PATTERNS: { kind: string; pattern: RegExp; isSecret?: (match: string) => boolean }[] = [
  { kind: 'supabase secret key', pattern: /sb_secret_[\w-]{16,}/g },
  {
    kind: 'supabase service_role token',
    pattern: /eyJ[\w-]+\.[\w-]+\.[\w-]+/g,
    isSecret: (token) => Buffer.from(token.split('.')[1] ?? '', 'base64url').includes('service_role'),
  },
  {
    kind: 'database password',
    pattern: /postgres(?:ql)?:\/\/[^\s:/@'"`]+:[^\s@'"`]+@[\w.[\]:-]+/g,
    isSecret: (url) => {
      const [, password = '', host = ''] = /:([^:@]+)@([^:]+|\[.*?\])/.exec(url.replace(/^\w+:\/\//, '')) ?? []
      const isPlaceholder = password.startsWith('$') || /(^|\.)example\.com$/.test(host)
      return !isPlaceholder && !['127.0.0.1', 'localhost', 'host.docker.internal'].includes(host)
    },
  },
  { kind: 'private key', pattern: /-----BEGIN (?:[A-Z]+ )*PRIVATE KEY-----/g },
  { kind: 'github token', pattern: /(?:gh[pousr]_\w{36,}|github_pat_\w{40,})/g },
]

/** Says where a secret is, but never repeats it, because the result is printed. */
export function findSecrets(text: string): Finding[] {
  return PATTERNS.flatMap(({ kind, pattern, isSecret = () => true }) =>
    [...text.matchAll(pattern)]
      .filter(([match]) => isSecret(match))
      .map(({ index }) => ({ kind, line: text.slice(0, index).split('\n').length })),
  )
}

export function isForbiddenFile(path: string): boolean {
  return /(^|\/)\.env(\.(?!example$)[^/]*)?$/.test(path)
}
