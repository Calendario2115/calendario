# Korepetycje

Kalendarz i rozliczenia dla korepetytora. Na razie działa szkielet: logowanie i domyślna
stawka. Zakres, reguły i architekturę opisuje [CLAUDE.md](CLAUDE.md).

## Wymagania

- Node 22.12 lub nowszy i `corepack enable` (udostępnia `pnpm`)
- Docker Desktop
- [Supabase CLI](https://supabase.com/docs/guides/cli)

## Pierwsze uruchomienie

```bash
pnpm install
supabase start

export MIGRATION_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:55322/postgres
export APP_USER_PASSWORD=app_user
pnpm db:migrate
pnpm db:provision

cp apps/web/.env.example apps/web/.env.local
supabase status -o env    # wartość PUBLISHABLE_KEY wpisz do .env.local
pnpm dev                  # http://localhost:3000
```

Rejestracji nie ma. Lokalne konto założysz tak:

```bash
eval "$(supabase status -o env)"
curl -X POST "$API_URL/auth/v1/admin/users" -H "apikey: $SECRET_KEY" \
  -H 'Content-Type: application/json' \
  -d '{"email":"ja@example.com","password":"moje-haslo-123","email_confirm":true}'
```

## Polecenia

| Polecenie | Działanie |
|---|---|
| `pnpm check` | lint, typy, granice architektury i testy; wymaga `pnpm db:up` |
| `pnpm db:up` | baza do testów (Postgres 17 w Dockerze, port 54330) |
| `pnpm test:e2e` | testy w przeglądarce; wymagają `supabase start`, migracji i raz `pnpm --filter @korepetycje/web exec playwright install chromium` |
| `pnpm db:generate` | nowa migracja po zmianie `packages/db/src/schema.ts` |
| `pnpm db:migrate` | wykonanie migracji na bazie z `MIGRATION_DATABASE_URL` |
| `pnpm db:provision` | ustawienie hasła roli `app_user` z `APP_USER_PASSWORD` |

Nowa tabela wymaga też ręcznej migracji z RLS i uprawnieniami. Wzór:
`packages/db/migrations/0001_enable_row_level_security.sql`.

## Baza w Supabase

1. Załóż projekt w regionie UE. W ustawieniach logowania wyłącz rejestrację
   nowych użytkowników i ustaw minimalną długość hasła na 12 znaków.
2. Uruchom `db:migrate` i `db:provision` z adresem właściciela bazy i długim, losowym hasłem
   (np. z `openssl rand -hex 32`). Do bazy trafia tylko jego hash.
   Schematu `app` nie dodawaj do udostępnianych przez API.
3. W `DATABASE_URL` aplikacji ustaw rolę `app_user`. Przez pooler nazwa użytkownika to
   `app_user.<identyfikator projektu>`. Nigdy nie podawaj tu właściciela bazy: omija RLS.
   Połączenia poza tym komputerem są szyfrowane domyślnie. Włącz też w panelu
   „Enforce SSL”. Żeby dodatkowo sprawdzać certyfikat serwera, dopisz `?sslmode=verify-full`
   i wskaż certyfikat z panelu w `NODE_EXTRA_CA_CERTS`.
4. Konto korepetytora dodaj w panelu, w sekcji Authentication.
5. Na hostingu ustaw tylko trzy zmienne z `apps/web/.env.example`. Hasło właściciela bazy trzymaj
   w menedżerze haseł, a klucza `service_role` nie używaj nigdzie.

Jeśli sekret wycieknie, samo usunięcie go z repozytorium nie wystarczy. Od razu ustaw nowy:
hasło `app_user` przez `db:provision`, pozostałe w panelu Supabase.

## Zmiana dostawcy Postgresa

Wykonaj migracje i `db:provision` na nowej bazie, przenieś dane i zmień `DATABASE_URL`.
Kod się nie zmienia. Logowanie może zostać w Supabase; jego zmiana dotyczy tylko
`apps/web/src/auth`, ale wymaga przeniesienia kont z zachowaniem ich identyfikatorów.

## Kopia zapasowa

Darmowy plan Supabase nie robi kopii automatycznie. Kopia zawiera dane uczniów, więc trzymaj
ją w bezpiecznym miejscu i nigdy w repozytorium.

```bash
# DATABASE_OWNER_URL to adres właściciela bazy, połączenie bezpośrednie lub session pooler
docker run --rm postgres:17-alpine pg_dump "$DATABASE_OWNER_URL" \
  --schema=app --schema=drizzle --format=custom > korepetycje.dump
```

Odtwarzanie do pustej bazy, w której istnieje rola `app_user`:

```bash
docker run --rm -i postgres:17-alpine pg_restore --no-owner \
  --dbname "$NEW_DATABASE_OWNER_URL" < korepetycje.dump
```

Konta logowania są osobno, w Supabase Auth. Ta kopia ich nie obejmuje.
