# Korepetycje

Kalendarz i rozliczenia dla korepetytora, który uczy wielu uczniów. Aplikacja ma w każdej
chwili odpowiadać na dwa pytania: **kto i kiedy ma zajęcia** oraz **kto powinien zapłacić**.

Używana głównie na telefonie. W pierwszej wersji jeden korepetytor, jedno konto.

## Zakres

**Pierwsza wersja:** uczniowie, kalendarz (zajęcia jednorazowe i cykliczne), rozliczenia,
lista „do zapłaty”, miesięczne podsumowanie ucznia, ustawienia.

**Później, jako moduły:** rezerwacje, widok rodzica, wielu korepetytorów i firma,
zajęcia grupowe, powiadomienia e-mail/SMS, płatności online.

Nie buduj funkcji z listy „później” bez wyraźnej prośby. Nie blokuj ich jednak modelem danych.

## Architektura: SDK z modułami

Logika domeny żyje w SDK. Aplikacja webowa jest tylko jednym z jego klientów.

```
packages/sdk/        czysty TypeScript: reguły domeny
  src/shared/        rdzeń: Money, daty, identyfikatory, błędy, Clock, kontekst wywołania
  src/modules/
    workspaces/      przestrzenie danych, członkostwo i role
    students/        uczniowie i ich indywidualne ustawienia
    scheduling/      zajęcia, serie, wyjątki od serii
    billing/         należności, wpłaty, saldo, zasady płatności
    settings/        ustawienia domyślne korepetytora
packages/db/         Postgres przez Drizzle: repozytoria, migracje SQL i reguły RLS
apps/web/            Next.js (App Router): UI, logowanie, składanie zależności
docs/specs/          specyfikacje funkcji
```

Zasady:

- Zależności idą w jedną stronę: `apps/web` → `packages/db` → `packages/sdk`.
  `apps/web` może też importować SDK bezpośrednio.
- SDK nie importuje Next.js, Reacta, Drizzle ani Supabase i nie czyta zmiennych środowiskowych.
- `shared` jest mały i nie zna żadnego modułu. Zmiana w `shared` albo w publicznym API modułu
  idzie w osobnym PR z uzasadnieniem.
- Zależności między modułami nie tworzą cykli: `billing` zna `scheduling` i `students`,
  a one nie wiedzą o `billing`.
- Każda operacja SDK dostaje kontekst (`userId`, `workspaceId`, `role`) i sprawdza uprawnienia.
  Kontekst powstaje na serwerze z sesji i członkostwa, nigdy z danych klienta.
- Supabase to tylko hosting bazy i logowanie. Kod Supabase Auth jest w jednym katalogu
  `apps/web`. Nie używaj usług dostępnych wyłącznie na Vercelu.
- SDK definiuje interfejsy repozytoriów i zegara (`Clock`), a implementacje dostaje z zewnątrz.
- Każdy moduł ma publiczne API w `index.ts`. Moduły nie importują nawzajem swoich plików
  wewnętrznych.
- Moduł musi dać się testować bez pozostałych. Nowa funkcja z listy „później” to nowy moduł,
  a nie warunki dopisane w istniejących.
- W komponentach i server actions nie ma reguł biznesowych: walidują wejście, wołają SDK
  i zwracają wynik.
- Nie twórz systemu wtyczek, szyny zdarzeń ani abstrakcji na zapas. Granice modułów wystarczą.

## Słownik

| Kod | Interfejs | Znaczenie |
|---|---|---|
| `Workspace` | niewidoczny w pierwszej wersji | właściciel danych: jeden korepetytor, później firma |
| `Student` | uczeń | osoba, z którą odbywają się zajęcia |
| `Lesson` | zajęcia | pojedynczy termin |
| `LessonSeries` | zajęcia cykliczne | reguła powtarzania, z której wynikają terminy |
| `Charge` | należność | kwota za zajęcia |
| `Payment` | wpłata | kwota i data, wpisane ręcznie |
| `BillingRule` | zasada płatności | kiedy uczeń ma zapłacić |
| `Balance` | saldo | suma wpłat minus suma należności |

## Reguły domeny

**Cena**
- Stawka jest za godzinę (60 minut). Domyślna jest w ustawieniach (początkowo 80 zł/h),
  a dla każdego ucznia można ustawić własną.
- Należność to stawka × czas trwania, zaokrąglona do grosza: 90 minut przy 80 zł/h to 120 zł.
- Dla pojedynczych zajęć można wpisać inną kwotę końcową. Zastępuje ona wyliczoną.
- Zmiana stawki nie zmienia należności za zajęcia, które już się odbyły.

**Zajęcia**
- Korepetytor ustawia czas trwania oraz częstotliwość: co N dni, tygodni lub miesięcy.
- Serię można zakończyć datą albo zostawić bezterminową.
- Pojedynczy termin można przenieść, zmienić lub odwołać bez wpływu na resztę serii.
- Po zakończeniu terminu zajęcia same liczą się jako odbyte. Oznacza się tylko wyjątki.
- Odwołane zajęcia zostają w kalendarzu jako odwołane. Przy odwołaniu wybiera się
  „płatne” lub „niepłatne”, domyślnie niepłatne.

**Płatności**
- Zasada płatności jest ustawiana dla ucznia: po N zajęciach, po każdych zajęciach,
  raz w miesiącu albo z góry za pakiet N zajęć.
- Żadna zasada nie jest wspólna dla wszystkich. N też ustawia się osobno dla ucznia.
- Należność powstaje za zajęcia odbyte oraz odwołane płatne. Oba rodzaje wchodzą do licznika N.
- Niezapłacona należność przechodzi dalej. Uczeń płacący po każdych zajęciach, który ma
  zaległość za poprzednie (np. odwołane płatne), przy następnych płaci za oba terminy.
- Przypomnienie pokazuje pełną kwotę do pobrania, razem z zaległościami i po odjęciu nadpłat.
- Wpłaty mogą być częściowe, a nadpłata przechodzi na kolejne zajęcia.
- Status „do zapłaty” i saldo są zawsze wyliczane, nigdy zapisywane jako osobna flaga.
- Przypomnienia są tylko w aplikacji: przy zajęciach w kalendarzu
  (np. „Do pobrania 160 zł: dzisiejsze zajęcia i zaległe z 12 maja”) i na liście „do zapłaty”.

## Dane

- Kwoty to liczby całkowite w groszach. Nigdy `float`.
- Czas zapisuj w UTC (`timestamptz`), a powtarzanie licz w strefie `Europe/Warsaw`.
  Zajęcia o 17:00 zostają o 17:00 po zmianie czasu.
- Dane należą do workspace'u, nie do osoby. Każda tabela domenowa ma `workspace_id`
  i włączone RLS. Nowa tabela bez RLS to błąd.
- RLS jest drugą warstwą po uprawnieniach w SDK. Reguły czytają użytkownika własną funkcją
  w bazie, nie `auth.uid()`. Aplikacja łączy się rolą, która nie omija RLS.
- Schemat zmieniaj tylko migracjami w repozytorium, nigdy ręcznie w panelu Supabase.
- Nie edytuj migracji, która trafiła już do `main`. Dodaj nową.
- To dane prywatnych osób, często dzieci: zbieraj minimum. Do rozpoznania ucznia wystarczy imię
  lub pseudonim. Każde nowe pole z danymi osobowymi wymaga w specyfikacji odpowiedzi, do czego jest
  potrzebne. Nie zbieraj numeru PESEL, adresu, daty urodzenia ani informacji o zdrowiu.

## Bezpieczeństwo

- Do logów i komunikatów błędów nie trafiają dane uczniów, kwoty, hasła ani treść zapytań.
  Błędy bazy wychodzą z `packages/db` tylko jako `DatabaseError` z kodem.
- Sekrety są wyłącznie w zmiennych środowiskowych hostingu i w lokalnym `.env.local`. Czyta je
  tylko `apps/web/src/env.ts`. Nigdy nie nadawaj im przedrostka `NEXT_PUBLIC_`.
- Aplikacja nie dostaje klucza `service_role` ani adresu roota lub `app_admin`. Łączy się jako `app_user`.
- Migracje i kopie zapasowe wykonuje `app_admin`. Root służy tylko do `pnpm db:setup`.
  Nie dodawaj żadnej z tych ról uprawnień, żeby coś zadziałało.
- Nie osłabiaj nagłówków bezpieczeństwa ani szyfrowania połączenia, żeby coś zadziałało.

## Technologie

Next.js (App Router), TypeScript `strict`, Tailwind, shadcn/ui, Postgres, Drizzle,
Supabase (hosting bazy, Auth), Vercel, pnpm workspaces, Vitest, Playwright.

Nową zależność dodawaj tylko wtedy, gdy realnie oszczędza pracę, i napisz dlaczego.

## Sposób pracy

1. Większa funkcja zaczyna się od krótkiej specyfikacji w `docs/specs/`: cel, zakres,
   kryteria akceptacji. Poczekaj na akceptację, zanim napiszesz kod.
2. Zacznij od SDK i testów, potem adapter i migracja, na końcu interfejs.
3. Reguły rozliczeń i powtarzania zajęć pisz testem najpierw. Uwzględnij zmianę czasu,
   koniec miesiąca, wpłaty częściowe i nadpłaty.
4. Zmiany w interfejsie sprawdzaj w przeglądarce na szerokości telefonu (390 px).
5. Zanim uznasz zadanie za skończone, uruchom `pnpm check` i podaj wynik.

`pnpm check` uruchamia lint, sprawdzanie typów, kontrolę granic między pakietami i modułami
oraz testy, także na prawdziwym Postgresie. Wymaga działającej bazy testowej: `pnpm db:up`.
Testy w przeglądarce uruchamia `pnpm test:e2e`. Pozostałe polecenia opisuje `README.md`.

## Git i język

- Jedna funkcja to jedna gałąź (`feat/...`, `fix/...`) i małe commity.
- Do `main` scala tylko właściciel projektu.
- Kod, baza, commity i nazwy plików po angielsku. Interfejs i dokumentacja po polsku.
