# Pitlane · Serwis samochodowy

Projekt serwisu samochodowego (Projekt-Serwis). Aplikacja webowa dla dyspozytora niezależnego warsztatu. Dyspozytor przyjmuje samochód, zapisuje usterkę, szacuje koszt i wskazuje termin odbioru. Rejestr pozwala śledzić przebieg naprawy od przyjęcia po wydanie pojazdu. Dane trafiają do lokalnej bazy SQLite.

## Wykorzystane frameworki

| Nazwa | Wersja | Kategoria | Rola i elementy wykorzystane w kodzie | Porównanie |
|---|---|---|---|---|
| Next.js | 16.5.0 | A — aplikacja | App Router organizuje strony i segmenty dynamiczne. Route Handlers obsługują REST w tym samym procesie. Link i router prowadzą od rejestru do szczegółów i edycji. | Nuxt także zapewnia routing i serwer. Next.js współpracuje bezpośrednio z wybranymi komponentami React Bits i shadcn/ui. |
| Bootstrap | 5.3.9 | B — UI | Siatka row, col-md-6, col-12 i g-4 składa formularz. Klasy dostępności ukrywają opisy wizualnie. Arkusz motywu definiuje typografię, paletę, tabelę i nawigację. | Tailwind daje dokładną kontrolę przez klasy narzędziowe. Tutaj siatka Bootstrapa wystarcza do ułożenia par pól i odstępów. |
| Playwright Test | 1.65.2 | C — testy | Chromium wykonuje akcje dyspozytora. Lokatory po rolach i etykietach weryfikują interfejs. Klient HTTP sprawdza API. webServer uruchamia wersję produkcyjną na oddzielnej bazie. | Vitest dobrze nadaje się do funkcji walidujących. Playwright pozwala w jednym scenariuszu kliknąć „Zapisz”, obejrzeć wynik i sprawdzić rekord po HTTP. |

Dodatkowo React Bits animuje licznik otwartych napraw. Formularze, okna potwierdzeń, mobilna nawigacja i szkielety korzystają ze współdzielonych komponentów shadcn/ui. Źródła i licencje znajdują się w plikach komponentów i katalogu `licenses/`.

## Uruchomienie
Wymagany Node.js od 22.14 z modułem node:sqlite i npm. W katalogu projektu wykonaj kolejno:
```powershell
npm ci
Copy-Item .env.example .env
npm run demo
npm run dev
```
Na Linux/macOS użyj `cp .env.example .env`. Otwórz http://127.0.0.1:3000. Import demo tworzy 27 fikcyjnych zleceń w pustej bazie. Do istniejącej bazy dopisuje jednorazowo 15 nowych zleceń. Ponowne uruchomienie pomija zaimportowaną partię. Zmienna `DATABASE_PATH` określa plik SQLite (domyślnie `./data/pitlane.sqlite`). Katalog tworzy się automatycznie. Lokalna aplikacja nasłuchuje na interfejsie pętli zwrotnej.

### Pierwsze logowanie

Przy pierwszym wejściu lokalny warsztat wyświetli formularz aktywacji. Ustal i potwierdź własne hasło (10–128 znaków) dla loginu `pracownik`. Konto jest wspólne dla jednego stanowiska. Nazwę wyświetlaną można zmienić w ustawieniach konta. Sesja trwa do ośmiu godzin. Przycisk „Wyloguj się” kończy ją natychmiast.

### Wersja produkcyjna

Po instalacji zależności wykonaj `npm run build`, następnie `npm start`. Jeśli port 3000 jest zajęty, użyj np. `npm start -- -p 3318` i otwórz odpowiedni port w przeglądarce. Na Windowsie z blokadą skryptów PowerShell polecenia można wywołać jako `npm.cmd` i `npx.cmd`. Sprawdzono na Node.js 22.14.0. Ta wersja Node wypisuje informację o eksperymentalnym module SQLite.

## Uruchomienie testów

```sh
npx playwright install chromium
npm run build
npm test
```

Port 3383 musi być wolny. Testy tworzą własną bazę w ignorowanym katalogu `test-results/`. Każde uruchomienie jest niezależne od danych demonstracyjnych. GitHub Actions wykonuje instalację, kompilację i testy przy push oraz pull request.

8 grudnia 2026 r. wszystkie **18 testów** przeszło lokalnie na wersji produkcyjnej. Obejmują wybór marki i zależnego modelu, edycję starszych nazw pojazdów, pełny cykl zlecenia, szybkie przejścia statusu, oznaczenie zaległego odbioru i anulowanie usunięcia, walidację po obu stronach, błędny JSON i brak zasobu, filtrowanie i paginację, skrót do zaległych odbiorów, wyszukiwanie z nagłówka, pusty pulpit, ponowienie po błędzie, aktywację i logowanie, blokadę stron i API, wylogowanie, cennik i edycję nazwy pracownika, preferencję powiadomień oraz ekran o szerokości 360 px. Osobny test zapisuje rekord w jednym procesie Node i odczytuje go w nowym procesie.

## Bezpieczeństwo i trwałość

6 grudnia 2026 r. `npm audit --include=dev` zgłosił **0 znanych podatności** w sprawdzonym zestawie zależności z pliku blokady. Wynik dotyczy stanu bazy zgłoszeń w dniu audytu.

API sprawdza typy, limity długości, daty kalendarzowe, status i całkowitą kwotę w groszach. SQL używa parametrów wiązanych. React renderuje wprowadzone opisy jako tekst. Import przykładowych zleceń korzysta z transakcji SQLite. Pliki środowiska, robocze bazy z danymi klientów, zależności i ślady testów są pomijane przez Git. Hasło pracownika chroni scrypt z losową solą. Serwer sprawdza sesję dla stron warsztatu i endpointów z danymi. W SQLite przechowywany jest skrót losowego tokenu sesji. Ciasteczko ma ustawienia HttpOnly i SameSite=Lax, a przy HTTPS również Secure. Po pięciu błędnych hasłach następuje minutowa przerwa.

## API
| Metoda i ścieżka | Zastosowanie |
|---|---|
| GET /api/orders | Lista od najnowszego numeru. Parametry q, status, overdue (1 oznacza otwarte zlecenia po terminie odbioru), page (od 1), size (1–100) i sort (newest, price-asc, price-desc, created-asc, created-desc, due-asc, due-desc). Zwraca items, total, page, size. |
| POST /api/orders | Tworzy zlecenie, zwraca rekord, 201 i Location. |
| GET /api/orders/[id] | Szczegóły zlecenia, 200 albo 404. |
| PUT /api/orders/[id] | Zastępuje komplet edytowalnych pól zlecenia, 200. |
| PATCH /api/orders/[id] | Przesuwa zlecenie o jeden etap. Pole status zawiera następny status. Przy konflikcie aktualnego etapu API zwraca 409. |
| DELETE /api/orders/[id] | Usuwa zlecenie, 204. |
| GET /api/overview | Liczebność statusów, liczbę zaległych odbiorów, przyjęcia z siedmiu dni, ostatnie zlecenia i ustawienia. |
| GET /api/settings | Nazwa użytkownika i ustawienia powiadomień. |
| PUT /api/settings/[section] | Sekcja account (name) lub notifications (pickup jako boolean). |
| POST /api/session | Pierwsza aktywacja z setup=true i password albo logowanie z login i password. Ustawia ciasteczko sesji. |
| DELETE /api/session | Wylogowanie i unieważnienie sesji. |

Przykład żądania w zalogowanej sesji do pustej bazy, metoda `POST /api/orders`, nagłówek `Content-Type: application/json`:
```json
{"vehicle":"Volvo V60","plate":"WE 4189X","customer":"Jan Wilk","service":"Wymiana oleju","notes":"","status":"Przyjęte","due":"2026-12-10","cents":48000}
```
Przykładowa odpowiedź 201 przy utworzeniu 6 grudnia:
```json
{"id":1,"vehicle":"Volvo V60","plate":"WE 4189X","customer":"Jan Wilk","service":"Wymiana oleju","notes":"","status":"Przyjęte","due":"2026-12-10","cents":48000,"created":"2026-12-06"}
```
`cents` oznacza całkowitą kwotę w groszach. Dostępne statusy to Przyjęte, W naprawie, Do odbioru i Wydane. Walidacja błędnego JSON lub pól zwraca 400, brak zasobu zwraca 404. Błędy formularza zawierają mapę `fields` z komunikatem dla każdego błędnego pola.

## Strony aplikacji

| Adres | Co możesz zrobić |
|---|---|
| / | Sprawdź liczbę otwartych napraw, przyjęcia z siedmiu dni i pięć ostatnich zleceń. Kliknij status lub „Po terminie odbioru”, aby otworzyć przefiltrowany rejestr. Na komputerze klawisz / uruchamia wyszukiwanie w nagłówku. |
| /zlecenia | Wyszukuj po numerze, pojeździe, rejestracji, kliencie lub usłudze. Łącz filtr statusu z opcją „Po terminie”. Sortuj według wyceny, daty przyjęcia lub terminu odbioru w obu kierunkach, również na liście wielostronicowej. |
| /zlecenia/nowe | Wybierz markę, następnie model, ustal wycenę i termin. Opcja „Pojazd spoza listy…” umożliwia wpisanie innej nazwy. |
| /zlecenia/[id] | Zobacz kartę naprawy, notatki i wycenę. Przyciskiem obok statusu przejdź do następnego etapu. Karta i rejestr pokazują otwarte zlecenia po terminie odbioru na czerwono od następnego dnia. Usunięcie wymaga potwierdzenia. |
| /zlecenia/[id]/edycja | Zmień zakres usługi, koszt, termin lub status. |
| /logowanie | Aktywuj konto przy pierwszym uruchomieniu lub zaloguj się. |
| /ustawienia | Zapisz nazwę użytkownika, włącz powiadomienia o odbiorze lub wyloguj się. |
| /cennik | Porównaj przykładowe widełki robocizny dla wybranych usług w PLN. |

Kwoty w cenniku to szacunki demonstracyjne Pitlane. Przyjęto orientacyjne stawki robocizny spotykane w warszawskich warsztatach. [Avenor Cars](https://avenorcars.pl/cennik/) · [Serwis HESS](https://www.hess.com.pl/cennik/)

## Zrzuty ekranu

![Dyspozytornia z 27 przykładowymi zleceniami](docs/img/dyspozytornia.png)

![Mobilny rejestr zleceń](docs/img/telefon.png)

![Szacunkowe ceny robocizny](docs/img/cennik.png)

Dodatkowe widoki pokazują [pustą dyspozytornię](docs/img/brak-zlecen.png) i [ustawienia konta pracownika](docs/img/konto.png).

## Oddanie projektu

Repozytorium zawiera trzy kolejne wersje: `czesc-1` (API i baza), `czesc-2` (interfejs i zrzuty) i `czesc-3` (testy, bezpieczeństwo i materiały). Przebudowany panel pracownika z wyszukiwaniem w nagłówku i filtrem zaległych odbiorów ma tag `czesc-3-v6`. [Zgłoszenie tematu](docs/ZGLOSZENIE.md) zawiera opis do Moodle. [Scenariusz prezentacji](docs/PREZENTACJA.md) prowadzi przez pokaz aplikacji, kodu i testów.

Po utworzeniu pustego repozytorium na swoim koncie GitHub lub GitLab wykonaj w tym katalogu `git remote add origin ADRES_REPOZYTORIUM` i `git push --atomic -u origin main --tags`. Udostępnij repozytorium prowadzącemu, wpisz jego adres w zgłoszeniu i przekaż na Moodle link do odpowiedniego tagu zgodnie z harmonogramem.
