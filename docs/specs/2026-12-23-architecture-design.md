# Architektura: projekt

Status: zaakceptowany 2026-12-23. Data: 2026-12-23.

## Cel

Aplikacja ma się łatwo rozwijać: od jednego korepetytora do wielu użytkowników, firm,
panelu rodzica i płatności online. Zmiana dostawcy bazy albo hostingu nie może ruszać
reguł domeny. Duża część kodu powstaje z AI, więc granice mają pilnować się same.

**Poza zakresem:** funkcje z listy „później”, przejście na bazę inną niż Postgres, osobny
serwer API, szczegółowe reguły rozliczeń i powtarzania zajęć (dostaną własne specyfikacje).

**Porażką byłoby:** abstrakcje na zapas, przez które prosta funkcja wymaga zmian w wielu
miejscach, albo rdzeń, do którego każdy moduł dopisuje swoje warunki.

## Rozważone podejścia

| Podejście | Zysk | Koszt |
|---|---|---|
| A. Klient Supabase | najszybszy start | adapter związany z dostawcą, transakcje tylko przez funkcje w bazie |
| **B. Postgres przez Drizzle, Supabase jako hosting i logowanie** | dowolny dostawca Postgresa, zwykłe transakcje | dodatkowa zależność, ręczne przekazanie użytkownika do RLS |
| C. Osobny serwer API | gotowe pod aplikację mobilną | drugi deploy i więcej kodu |

Wybrane: **B**. C można dodać później, bo logika jest w SDK.

## Struktura

```
packages/sdk/        reguły domeny, czysty TypeScript
  src/shared/        rdzeń: Money, daty, identyfikatory, błędy, Clock, kontekst wywołania
  src/modules/       workspaces, students, scheduling, billing, settings
packages/db/         schemat Drizzle, migracje SQL, repozytoria, RLS
apps/web/            Next.js: UI, logowanie, składanie zależności
```

`packages/db` zastępuje `packages/supabase`, a migracje leżą w `packages/db/migrations/`.
Kod Supabase Auth jest tylko w jednym katalogu `apps/web`, za interfejsem zwracającym
identyfikator zalogowanego użytkownika.

## Rdzeń i moduły

- `shared` jest mały i zmienia się rzadko. Nie zna żadnego modułu.
- Stabilne jest publiczne API modułu (`index.ts`). Jego wnętrze może się zmieniać.
- Zależności między modułami nie tworzą cykli: `billing` korzysta z API `scheduling`
  i `students`, a one nie wiedzą o `billing`.
- Nowa funkcja z listy „później” to nowy moduł korzystający z publicznych API. Na przykład
  płatności online zapisują wpłatę przez API `billing`.

## Workspace i uprawnienia

- Dane należą do workspace'u, nie do osoby. Każda tabela domenowa ma `workspace_id`.
- `workspaces`: `id`, `name`. `workspace_members`: `workspace_id`, `user_id`, `role`.
- W pierwszej wersji jedyna rola to `owner`. Workspace powstaje razem z kontem i nie widać
  go w interfejsie.
- Każda operacja SDK dostaje kontekst (`userId`, `workspaceId`, `role`) i sprawdza
  uprawnienia. Kontekst powstaje na serwerze, z sesji i członkostwa, nigdy z danych klienta.
- `user_id` nie ma klucza obcego do tabel Supabase Auth, żeby dało się zmienić dostawcę.

## Baza i RLS

- Interfejsy repozytoriów definiuje SDK, implementuje je `packages/db`.
- Operacja zapisująca kilka rzeczy naraz działa w jednej transakcji, przez interfejs z SDK.
- RLS jest drugą warstwą. Każde zapytanie aplikacji działa w transakcji, w której adapter
  ustawia identyfikator użytkownika. Reguły czytają go własną funkcją w bazie, a nie
  `auth.uid()`, która istnieje tylko w Supabase.
- Aplikacja łączy się rolą, która nie jest właścicielem tabel i nie omija RLS. Migracje
  używają osobnej roli.
- Tabele są w schemacie `app`, którego nie wystawia automatyczne API Supabase.

## Deploy

- Aplikacja musi działać przez zwykłe `next build` i `next start`. Bez usług dostępnych
  tylko na Vercelu.
- Zmienne środowiskowe są czytane i sprawdzane w jednym pliku w `apps/web`.
- Baza stoi w regionie UE.

## Ochrona przed zepsuciem

`pnpm check` uruchamia:

1. lint, sprawdzanie typów i testy,
2. kontrolę importów: kierunek zależności, zakaz sięgania do wnętrza modułów, zakaz
   Reacta, Next.js i bazy w SDK,
3. wspólny zestaw testów repozytoriów na wersji w pamięci i na prawdziwym Postgresie,
4. testy RLS: użytkownik jednego workspace'u nie odczyta ani nie zmieni danych drugiego,
   a tabela w schemacie `app` bez RLS powoduje błąd.

Zmiana w `shared` albo w publicznym API modułu idzie w osobnym PR z uzasadnieniem.

## Koszty (stan na grudzień 2026, przed startem sprawdzić cenniki)

- Rozwój: 0 USD na darmowych planach.
- Vercel Hobby: 0 USD, użytek niekomercyjny (ustalenie właściciela projektu). Płatny dostęp
  dla innych korepetytorów lub firm wymaga planu Pro (20 USD/mies. za osobę) albo innego hostingu.
- Supabase Free: 500 MB bazy, brak automatycznych kopii, pauza po tygodniu bez aktywności.
- Prawdziwe dane uczniów wymagają kopii zapasowych: Supabase Pro (od 25 USD/mies.) albo
  własny, regularny i sprawdzony eksport bazy.

## Zmiany w CLAUDE.md po akceptacji

- `owner_id` → `workspace_id`; nowy moduł `workspaces` i pojęcie `Workspace` w słowniku.
- `packages/supabase` → `packages/db`; nowe miejsce migracji; Drizzle w technologiach.
- Uprawnienia w SDK, RLS jako druga warstwa.
- Kontrola granic w `pnpm check` i osobny PR dla zmian w rdzeniu.

## Kryteria akceptacji szkieletu

- `pnpm check` przechodzi i odrzuca celowo dodany niedozwolony import.
- Nowe konto dostaje dokładnie jeden workspace z rolą `owner`.
- Test potwierdza izolację dwóch workspace'ów na prawdziwym Postgresie.
- Ta sama aplikacja działa z Postgresem w Supabase i lokalnym po zmianie samej konfiguracji.

## Do decyzji wykonawcy

Narzędzie do kontroli importów, sterownik Postgresa, sposób uruchamiania Postgresa
w testach oraz nazwy ról i funkcji w bazie.
