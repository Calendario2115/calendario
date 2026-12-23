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

ROOT_DATABASE_URL=postgres://postgres:postgres@127.0.0.1:55322/postgres \
  APP_ADMIN_PASSWORD=app_admin APP_USER_PASSWORD=app_user pnpm db:setup
MIGRATION_DATABASE_URL=postgres://app_admin:app_admin@127.0.0.1:55322/postgres pnpm db:migrate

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
| `pnpm db:setup` | tworzy role `app_admin` i `app_user` albo zmienia ich hasła; jedyne polecenie, które wymaga konta root |
| `pnpm db:migrate` | wykonanie migracji jako `app_admin` na bazie z `MIGRATION_DATABASE_URL` |

Nowa tabela wymaga też ręcznej migracji z RLS i uprawnieniami. Wzór:
`packages/db/migrations/0001_enable_row_level_security.sql`.

## Role w bazie

| Rola | Kto jej używa | Co może |
|---|---|---|
| `postgres` (root) | tylko `pnpm db:setup`, raz na początku | wszystko |
| `app_admin` | migracje i kopie zapasowe | zarządza schematem `app` i widzi wszystkie jego dane; nie ma dostępu do kont logowania ani innych ról |
| `app_user` | działająca aplikacja | odczyt i zapis danych tylko w granicach RLS |

## Baza w Supabase

1. Załóż projekt w regionie UE. W ustawieniach logowania wyłącz rejestrację
   nowych użytkowników i ustaw minimalną długość hasła na 12 znaków.
2. Wygeneruj dwa hasła (`openssl rand -hex 32`) i uruchom `db:setup` z adresem roota.
   Do bazy trafiają tylko ich hashe. Potem wykonaj `db:migrate` jako `app_admin`.
   Schematu `app` nie dodawaj do udostępnianych przez API.
3. W `DATABASE_URL` aplikacji ustaw rolę `app_user`. Przez pooler nazwa użytkownika to
   `app_user.<identyfikator projektu>`. Nigdy nie podawaj tu `app_admin` ani roota: omijają RLS.
   Połączenia poza tym komputerem są szyfrowane domyślnie. Włącz też w panelu
   „Enforce SSL”. Żeby dodatkowo sprawdzać certyfikat serwera, dopisz `?sslmode=verify-full`
   i wskaż certyfikat z panelu w `NODE_EXTRA_CA_CERTS`.
4. Konto korepetytora dodaj w panelu, w sekcji Authentication.
5. Na hostingu ustaw tylko trzy zmienne z `apps/web/.env.example`. Hasła roota i `app_admin` trzymaj
   w menedżerze haseł, a klucza `service_role` nie używaj nigdzie.

Jeśli sekret wycieknie, samo usunięcie go z repozytorium nie wystarczy. Od razu ustaw nowy:
hasła `app_admin` i `app_user` przez `db:setup`, pozostałe w panelu Supabase.

## Deploy

Każdy push na `main` uruchamia w GitHub Actions `pnpm check` i build, a po sukcesie deploy
na Vercel (`.github/workflows/ci.yml`). Pull requesty są tylko sprawdzane.

**Migracje są ręczne.** Jeśli zmiana zawiera migrację, przed scaleniem wykonaj `pnpm db:migrate`
na bazie produkcyjnej. Do końca deployu działa jeszcze stara wersja aplikacji, więc migracja
musi do niej pasować.

Konfiguracja, raz:

1. W Vercelu utwórz pusty projekt, bez podłączania repozytorium. W ustawieniach ustaw
   Root Directory na `apps/web`, a wersję Node na 22.x.
2. Dodaj w nim dla środowiska Production trzy zmienne z `apps/web/.env.example`.
   `DATABASE_URL` ma używać roli `app_user` i poolera Supabase.
3. Utwórz token w ustawieniach konta Vercel.
4. W GitHubie, w Settings → Secrets and variables → Actions, dodaj sekrety:
   `VERCEL_TOKEN`, `VERCEL_ORG_ID` (Team ID z ustawień zespołu) i `VERCEL_PROJECT_ID`
   (Project ID z ustawień projektu).

Region funkcji (`fra1`, Frankfurt) jest w `apps/web/vercel.json`. Ustaw go blisko bazy.

## Zmiana dostawcy Postgresa

Wykonaj `db:setup` na nowej bazie, odtwórz w niej kopię zapasową i zmień `DATABASE_URL`.
Kod się nie zmienia. Logowanie może zostać w Supabase; jego zmiana dotyczy tylko
`apps/web/src/auth`, ale wymaga przeniesienia kont z zachowaniem ich identyfikatorów.

## Kopia zapasowa

Darmowy plan Supabase nie robi kopii automatycznie. Kopia zawiera dane uczniów, więc trzymaj
ją w bezpiecznym miejscu i nigdy w repozytorium.

```bash
# ADMIN_DATABASE_URL to adres z rolą app_admin, połączenie bezpośrednie lub session pooler
docker run --rm postgres:17-alpine pg_dump "$ADMIN_DATABASE_URL" \
  --schema=app --schema=drizzle --format=custom > korepetycje.dump
```

Odtwarzanie do pustej bazy, po wykonaniu w niej `db:setup`:

```bash
docker run --rm -i postgres:17-alpine pg_restore --no-owner \
  --dbname "$NEW_ADMIN_DATABASE_URL" < korepetycje.dump
```

Konta logowania są osobno, w Supabase Auth. Ta kopia ich nie obejmuje.
