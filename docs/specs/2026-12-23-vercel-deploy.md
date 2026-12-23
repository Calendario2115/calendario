# Automatyczny deploy na Vercel

Stan: zaakceptowane 23 grudnia 2026.

## Cel

Scalenie do `main` jest jedynym krokiem wydania. Zepsuty commit nie trafia na produkcję.

## Zakres

- Pull request: `pnpm check` i build.
- Push na `main`: to samo, a po sukcesie deploy na produkcję.
- Poza zakresem: podglądy dla pull requestów, automatyczne migracje, testy w przeglądarce w CI.

## Rozważone podejścia

| Podejście | Decyzja |
|---|---|
| GitHub Actions i Vercel CLI | wybrane: repo zostaje w organizacji, a deploy czeka na testy |
| Integracja Vercela z GitHubem | plan Hobby nie wdraża prywatnych repozytoriów organizacji |
| Vercel Pro i integracja | 20 USD/mies. za osobę |

## Decyzje

- Aplikację buduje Vercel. Zmienne aplikacji są tylko tam, a GitHub zna jedynie token
  i identyfikatory Vercela.
- Migracje wykonuje się ręcznie przed scaleniem, bo hasło `app_admin` nie trafia do GitHuba.
  Migracja musi więc działać także z poprzednią wersją aplikacji.
- Funkcje działają w regionie `fra1`. `vercel.json` to tylko konfiguracja hostingu; aplikacja
  nadal działa przez zwykłe `next build` i `next start`.

## Ryzyko

Dokumentacja Vercela nie mówi, czy ograniczenie planu Hobby dla repozytoriów organizacji
obejmuje też deploy przez CLI. Rozstrzygnie to pierwszy deploy.

## Kryteria akceptacji

- Pull request uruchamia sprawdzanie i nie uruchamia deployu.
- Nieudane sprawdzanie na `main` zostawia na produkcji poprzednią wersję.
- Udane sprawdzanie na `main` publikuje nową wersję bez ręcznych kroków.
