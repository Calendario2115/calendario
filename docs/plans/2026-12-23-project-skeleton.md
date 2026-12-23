# Szkielet projektu: plan wdrożenia

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Cel:** działający szkielet, w którym korepetytor loguje się i zmienia domyślną stawkę, a `pnpm check` pilnuje granic architektury.

**Architektura:** SDK bez zależności zewnętrznych, `packages/db` (Drizzle + RLS), `apps/web` (Next.js). Ustawienie stawki przechodzi przez wszystkie warstwy i jest wzorem dla kolejnych modułów.

**Technologie:** pnpm workspaces, TypeScript, Vitest, dependency-cruiser, Drizzle, Postgres 17, Next.js 16, Tailwind 4, Supabase Auth, Playwright.

**Specyfikacja:** `docs/specs/2026-12-23-architecture-design.md`

## Ograniczenia globalne

- Obowiązuje `CLAUDE.md`. Kod i commity po angielsku, interfejs po polsku.
- Wersje: Node 22, `typescript@6.0.3` (typescript-eslint nie obsługuje jeszcze 7), `eslint@^9`, `postgres@^3` (sterownik dla Drizzle). Pozostałe: najnowsze stabilne.
- Pakiety: `@korepetycje/sdk`, `@korepetycje/db`, `@korepetycje/web`. Eksportują źródła TypeScript, bez osobnego budowania; Next.js używa `transpilePackages`.
- SDK w `src/` nie ma żadnych zależności npm ani modułów Node.
- Kwoty to całkowite grosze. Domyślna stawka: `8000`.
- Testy bazy: `postgres:17-alpine` w Dockerze, port `54330`. Lokalne logowanie: `supabase start`.
- Bez publicznej rejestracji: konto zakłada właściciel w Supabase, a workspace powstaje przy pierwszym logowaniu.
- Poza planem: uczniowie, kalendarz, rozliczenia, shadcn/ui, wdrożenie na produkcję.

## Na co uważać (Review Focus)

1. Dwie karty otwarte przy pierwszym logowaniu: powstaje jeden workspace (zadanie 3).
2. Kwoty wpisane jako `80,50`, `80.5` i `1 000` działają; `abc`, `-5` i `80,505` dają czytelny błąd (zadanie 1).
3. To samo połączenie z bazą po obsłużeniu Anny nie pokazuje jej danych następnemu użytkownikowi (zadanie 3).
4. Sesja wygasła przed zapisem formularza: przejście do logowania, bez błędu 500 (zadanie 4).
5. Wyłączony Docker lub brak zmiennej środowiskowej: komunikat mówi, co zrobić (zadania 3 i 4).

---

### Zadanie 1: Repozytorium i rdzeń SDK

**Pliki:**
- Utwórz: `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `eslint.config.mjs`, `.gitignore`, `.nvmrc`
- Utwórz: `packages/sdk/{package.json,tsconfig.json,vitest.config.ts}`, `packages/sdk/src/index.ts`
- Utwórz: `packages/sdk/src/shared/{money,ids,errors,clock,context,transaction,index}.ts`
- Test: `packages/sdk/src/shared/{money,ids,context}.test.ts`

**Udostępnia:**

```ts
type Grosze = number & { readonly __brand: 'Grosze' }
function grosze(value: number): Grosze            // InvalidAmountError, gdy to nie jest bezpieczna liczba całkowita
function parsePln(input: string): Grosze          // InvalidAmountError dla błędnej lub ujemnej kwoty
function formatPln(amount: Grosze): string

type UserId / WorkspaceId                         // string z marką, jak Grosze
function userId(value: string): UserId            // InvalidIdError, gdy to nie UUID
function workspaceId(value: string): WorkspaceId

class DomainError extends Error { readonly code: string }
class InvalidAmountError, InvalidIdError, ForbiddenError extends DomainError

interface Clock { now(): Date }
type Role = 'owner'
interface RequestContext { userId: UserId; workspaceId: WorkspaceId; role: Role }
function requireRole(ctx: RequestContext, allowed: readonly Role[]): void   // ForbiddenError

interface TransactionRunner<Repos> {
  run<T>(userId: UserId, work: (repos: Repos) => Promise<T>): Promise<T>
}
```

- [ ] **Krok 1:** Załóż workspace pnpm przez corepack (`packageManager: pnpm@12.30.1`), `strict` i `noUncheckedIndexedAccess`. Skrypty w katalogu głównym: `lint`, `typecheck`, `test` oraz `check`, który uruchamia je po kolei. ESLint zakazuje `process` w `packages/sdk/src`.
- [ ] **Krok 2:** Napisz testy:

```ts
expect(parsePln('80')).toBe(8000)
expect(parsePln('80,50')).toBe(8050)
expect(parsePln('80.5')).toBe(8050)
expect(parsePln('1 000')).toBe(100000)
for (const bad of ['', 'abc', '-5', '80,505', '1e3'])
  expect(() => parsePln(bad)).toThrow(InvalidAmountError)
expect(() => grosze(80.5)).toThrow(InvalidAmountError)
expect(formatPln(grosze(8050))).toBe('80,50\u00a0zł')
expect(() => userId('anna')).toThrow(InvalidIdError)
expect(() => requireRole(ctx, [])).toThrow(ForbiddenError)
```

- [ ] **Krok 3:** `pnpm test` → testy nie przechodzą, bo brakuje funkcji.
- [ ] **Krok 4:** Zaimplementuj. `parsePln` składa grosze z tekstu, bez mnożenia liczb zmiennoprzecinkowych.
- [ ] **Krok 5:** `pnpm check` → przechodzi. Commit: `feat: add workspace and sdk core`.

### Zadanie 2: Moduły `workspaces` i `settings` oraz kontrola granic

**Pliki:**
- Utwórz: `packages/sdk/src/modules/workspaces/{index,repository,service}.ts`
- Utwórz: `packages/sdk/src/modules/settings/{index,repository,service}.ts`
- Utwórz: `packages/sdk/testing/{index,in-memory-runner,repository-contract}.ts` (eksport `@korepetycje/sdk/testing`)
- Utwórz: `.dependency-cruiser.cjs`, `tooling/boundaries/{boundaries.test.ts,fixtures/}`
- Test: `service.test.ts` w obu modułach, `packages/sdk/testing/in-memory-runner.test.ts`

**Korzysta z:** zadanie 1.

**Udostępnia:**

```ts
interface Membership { workspaceId: WorkspaceId; role: Role }
interface WorkspaceRepository { ensurePersonal(userId: UserId, name: string): Promise<Membership> }
function resolveContext(runner: TransactionRunner<{ workspaces: WorkspaceRepository }>, userId: UserId): Promise<RequestContext>

interface WorkspaceSettings { defaultHourlyRate: Grosze }
interface SettingsRepository {
  find(workspaceId: WorkspaceId): Promise<WorkspaceSettings | null>
  save(workspaceId: WorkspaceId, settings: WorkspaceSettings): Promise<void>
}
type SettingsRunner = TransactionRunner<{ settings: SettingsRepository }>
function getSettings(runner: SettingsRunner, ctx: RequestContext): Promise<WorkspaceSettings>
function updateDefaultHourlyRate(runner: SettingsRunner, ctx: RequestContext, rate: Grosze): Promise<void>

// @korepetycje/sdk/testing
interface Repositories { workspaces: WorkspaceRepository; settings: SettingsRepository }
function createInMemoryRunner(): TransactionRunner<Repositories>
function describeRepositoryContract(name: string, createRunner: () => Promise<TransactionRunner<Repositories>>): void
```

- [ ] **Krok 1:** Testy usług: `getSettings` bez zapisu zwraca `8000`; po `updateDefaultHourlyRate(…, grosze(10000))` zwraca `10000`; ujemna stawka daje `InvalidAmountError`; obie funkcje wołają `requireRole(ctx, ['owner'])`. `resolveContext` nazywa workspace `Moje korepetycje`.
- [ ] **Krok 2:** Wspólny zestaw testów repozytoriów:
  - drugie `ensurePersonal` zwraca ten sam `workspaceId` i rolę `owner`,
  - dwóch użytkowników dostaje różne workspace'y,
  - `find` zwraca `null` przed zapisem, a po dwóch `save` ostatnią wartość,
  - błąd rzucony w `run` po `save` cofa zapis,
  - użytkownik B nie odczyta ustawień workspace'u A (`null`), a jego `save` do A kończy się błędem i nie zmienia danych.
- [ ] **Krok 3:** `pnpm test` → nie przechodzi. Zaimplementuj moduły i wersję w pamięci, która działa na kopii stanu i podmienia ją dopiero po udanym `run`. `pnpm test` → przechodzi.
- [ ] **Krok 4:** Test granic uruchamia dependency-cruiser na `fixtures/`. Każdy celowo zły import musi zostać zgłoszony regułą o podanej nazwie:

| Reguła | Zakaz |
|---|---|
| `sdk-no-external` | `packages/sdk/src` → npm lub moduły Node (oprócz plików `*.test.ts`) |
| `shared-no-modules` | `shared` → `modules` |
| `module-public-api` | import wnętrza innego modułu zamiast jego `index.ts` |
| `one-way-packages` | `sdk` → `db` lub `web`; `db` → `web` |
| `supabase-only-in-auth` | `@supabase/*` poza `apps/web/src/auth` |
| `db-only-in-server` | `@korepetycje/db` w `apps/web` poza `apps/web/src/server` |
| `no-circular` | cykle |

- [ ] **Krok 5:** Dodaj reguły i skrypt `boundaries` (sprawdza `packages` i `apps`, pomija `fixtures`), a potem włącz go do `check`.
- [ ] **Krok 6:** `pnpm check` → przechodzi. Commit: `feat: add workspaces and settings modules with boundary checks`.

### Zadanie 3: `packages/db` z RLS

**Pliki:**
- Utwórz: `compose.yaml` (Postgres 17, port `54330`, dane w `tmpfs`)
- Utwórz: `packages/db/{package.json,tsconfig.json,vitest.config.ts,drizzle.config.ts}`
- Utwórz: `packages/db/src/{schema,runner,workspace-repository,settings-repository,index}.ts`
- Utwórz: `packages/db/migrations/` (schemat z drizzle-kit, potem ręczna migracja SQL z RLS)
- Utwórz: `packages/db/scripts/{migrate,provision-app-user}.ts`
- Test: `packages/db/test/{global-setup,contract.test,rls.test}.ts`

**Korzysta z:** `TransactionRunner`, `Repositories`, `describeRepositoryContract`.

**Udostępnia:**

```ts
function createDbRunner(databaseUrl: string): TransactionRunner<Repositories> & { close(): Promise<void> }
```

Skrypty główne: `db:up`, `db:migrate` (czyta `MIGRATION_DATABASE_URL`), `db:provision` (nadaje roli `app_user` hasło z `APP_USER_PASSWORD`).

**Schemat `app`:**
- `workspaces(id uuid pk, name text not null, created_at timestamptz)`
- `workspace_members(workspace_id fk, user_id uuid, role text check (role = 'owner'), pk(workspace_id, user_id))`, bez klucza obcego do `auth.users`
- `workspace_settings(workspace_id pk fk, default_hourly_rate_grosze integer check (>= 0))`

- [ ] **Krok 1:** Globalne przygotowanie testów tworzy bazę o losowej nazwie, uruchamia migracje i usuwa ją po testach. Bez połączenia kończy się komunikatem: `Baza testowa nie działa. Uruchom Docker Desktop, a potem: pnpm db:up`.
- [ ] **Krok 2:** Uruchom wspólny zestaw testów na `createDbRunner` i dodaj testy RLS wykonywane jako `app_user`:
  - dziesięć równoczesnych `ensurePersonal` tego samego użytkownika tworzy jeden workspace,
  - przy puli z jednym połączeniem zapytanie bez użytkownika, wykonane po transakcji Anny, zwraca zero wierszy,
  - `insert` do `workspace_members` jest odrzucony, więc nikt nie dopisze się do cudzego workspace'u,
  - każda tabela w `app` ma `relrowsecurity = true`, a każda poza `workspaces` ma `workspace_id not null`,
  - `app_user` nie jest właścicielem tabel i ma `rolbypassrls = false`.
- [ ] **Krok 3:** `pnpm db:up && pnpm test` → nowe testy nie przechodzą.
- [ ] **Krok 4:** Napisz schemat i migrację RLS. O bezpieczeństwie decydują te fragmenty:

```sql
create function app.current_user_id() returns uuid language sql stable
as $$ select nullif(current_setting('app.user_id', true), '')::uuid $$;

create function app.ensure_personal_workspace(workspace_name text)
returns table (workspace_id uuid, role text)
language plpgsql security definer set search_path = ''
as $$
declare uid uuid := app.current_user_id(); new_id uuid;
begin
  if uid is null then raise exception 'missing user'; end if;
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(uid::text, 0));
  if not exists (select 1 from app.workspace_members m where m.user_id = uid) then
    insert into app.workspaces (name) values (workspace_name) returning id into new_id;
    insert into app.workspace_members (workspace_id, user_id, role) values (new_id, uid, 'owner');
  end if;
  return query select m.workspace_id, m.role from app.workspace_members m where m.user_id = uid;
end $$;
```

  Rola `app_user` powstaje, jeśli jej nie ma, bez hasła. Uprawnienia: `select` na wszystkich trzech tabelach, `insert` i `update` tylko na `workspace_settings`, `execute` na obu funkcjach (odebrane `public`). Członek widzi własne wiersze `workspace_members`, a pozostałe tabele przez członkostwo; `workspace_settings` ma ten sam warunek w `using` i `with check`.
- [ ] **Krok 5:** Zaimplementuj repozytoria i `run`: transakcja, w niej najpierw `select set_config('app.user_id', $1, true)`, potem `work`. Sterownik z `prepare: false`, bo pooler Supabase tego wymaga.
- [ ] **Krok 6:** `pnpm check` → przechodzi. Z zatrzymanym kontenerem pokazuje komunikat z kroku 1. Commit: `feat: add postgres adapter with row level security`.

### Zadanie 4: Aplikacja z logowaniem i ustawieniami

**Pliki:**
- Utwórz: `apps/web/{package.json,tsconfig.json,next.config.ts,postcss.config.mjs,playwright.config.ts,.env.example}`
- Utwórz: `apps/web/src/env.ts`, `apps/web/src/proxy.ts`
- Utwórz: `apps/web/src/auth/{index,refresh-session}.ts`
- Utwórz: `apps/web/src/server/{runner,context}.ts`
- Utwórz: `apps/web/src/app/{layout,page}.tsx`, `apps/web/src/app/globals.css`
- Utwórz: `apps/web/src/app/{logowanie,ustawienia}/{page.tsx,actions.ts}`
- Utwórz: `supabase/config.toml` (`supabase init`; wyłączona rejestracja, schemat `app` poza API)
- Test: `apps/web/src/env.test.ts`, `apps/web/e2e/{global-setup,settings.spec}.ts`

**Korzysta z:** `resolveContext`, `getSettings`, `updateDefaultHourlyRate`, `parsePln`, `formatPln`, `createDbRunner`.

**Udostępnia:**

```ts
// env.ts: jedyne miejsce z process.env w apps/web/src
function parseEnv(source: Record<string, string | undefined>): { databaseUrl: string; supabaseUrl: string; supabasePublishableKey: string }
// auth/index.ts
function getCurrentUserId(): Promise<UserId | null>
function signIn(email: string, password: string): Promise<{ ok: boolean }>
function signOut(): Promise<void>
// server/context.ts
function requireContext(): Promise<RequestContext>   // bez sesji: redirect('/logowanie')
```

- [ ] **Krok 1:** Test `parseEnv`: brak `DATABASE_URL` daje błąd zawierający `DATABASE_URL`, tak samo dla `SUPABASE_URL` i `SUPABASE_PUBLISHABLE_KEY`; komunikat nie zawiera żadnych wartości. Zaimplementuj z leniwym odczytem, żeby `next build` nie wymagał zmiennych. ESLint zakazuje `process.env` w reszcie `apps/web/src`.
- [ ] **Krok 2:** Napisz testy Playwright na szerokości 390 px. Przygotowanie zakłada użytkownika w lokalnym Supabase i odmawia działania, gdy `SUPABASE_URL` nie wskazuje na `127.0.0.1` lub `localhost`:
  - `/ustawienia` bez sesji przenosi na `/logowanie`,
  - złe hasło pokazuje `Nieprawidłowy e-mail lub hasło`,
  - po zalogowaniu pole `Domyślna stawka (zł/h)` ma `80,00`; zapis `100,50` pokazuje `Zapisano` i zostaje po odświeżeniu,
  - `abc` pokazuje `Podaj kwotę, np. 80 lub 80,50` i nie zmienia zapisanej stawki,
  - po usunięciu ciasteczek zapis formularza przenosi na `/logowanie`.
- [ ] **Krok 3:** Uruchom `supabase start`, `db:migrate`, `db:provision` i `pnpm test:e2e` → testy nie przechodzą.
- [ ] **Krok 4:** Zaimplementuj strony i akcje. `getCurrentUserId` sprawdza sesję przez `auth.getUser()`, nigdy przez samo odczytanie ciasteczka. `proxy.ts` tylko odświeża sesję. Strona główna przenosi do `/ustawienia`, dopóki nie ma kalendarza. Akcje walidują wejście, wołają SDK i zwracają wynik.
- [ ] **Krok 5:** `pnpm test:e2e` i `pnpm --filter @korepetycje/web build` → przechodzą. Obejrzyj obie strony w przeglądarce przy 390 px.
- [ ] **Krok 6:** `pnpm check` → przechodzi. Commit: `feat: add web app with login and settings`.

### Zadanie 5: Przenośność i dokumentacja

**Pliki:**
- Utwórz: `README.md`
- Zmień: `CLAUDE.md`

- [ ] **Krok 1:** Uruchom `next build` i `next start` dwa razy, zmieniając tylko `DATABASE_URL`: raz z bazą z Supabase, raz z bazą z `compose.yaml` po migracji. `pnpm test:e2e` przechodzi w obu przypadkach. Logowanie w obu działa przez lokalny Supabase.
- [ ] **Krok 2:** Opisz w `README.md` po polsku: wymagania, pierwsze uruchomienie, polecenia, zakładanie konta, zmianę dostawcy Postgresa i eksport kopii przez `pg_dump`.
- [ ] **Krok 3:** Usuń z `CLAUDE.md` akapit o powstaniu `pnpm check`. Zostaw opis tego, co polecenie sprawdza, i dodaj, że wymaga `pnpm db:up`.
- [ ] **Krok 4:** Dodaj tymczasowo import `react` w `packages/sdk/src/shared/money.ts`. `pnpm check` musi się nie udać. Cofnij import i sprawdź, że przechodzi.
- [ ] **Krok 5:** Commit: `docs: add setup guide and finalize check instructions`.
