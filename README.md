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

### Prezentacja warsztatu

Po instalacji zależności uruchom `npm run demo:pokaz`, a następnie `npm run dev`. W wersji demonstracyjnej główny login to **admin**, a hasło **admin123**. Administrator obsługuje terminarz, magazyn, zlecenia i konta pracowników. Konto z tym publicznym hasłem jest tworzone wyłącznie na wyraźne polecenie importu prezentacji. Używaj go tylko do lokalnego pokazu na fikcyjnych danych. Ponowny import nie zmienia hasła ani nie odblokowuje konta.

W magazynie znajdziesz filtry, materiały eksploatacyjne, części hamulcowe i dwie przykładowe dostawy. Terminarz obejmuje dzień importu i dwa kolejne dni. Przed kolejnym pokazem możesz ponownie wykonać import, aby dodać plan na nowe dni. Import zachowuje wcześniejsze wpisy, pomija zajęte terminy i nie powiela dostaw. Zwykłe `npm run demo` ładuje dane przykładowe bez tworzenia administratora.

### Pierwsze logowanie

Przy pierwszym uruchomieniu pustej bazy ustaw własne hasło dla loginu `admin` (10–128 znaków). Aktywacja działa tylko do utworzenia pierwszego konta. Sesja trwa do ośmiu godzin. „Wyloguj się” kończy ją natychmiast.

### Konta i uprawnienia

| Operacja | Doradca | Mechanik | Administrator |
|---|:---:|:---:|:---:|
| Tworzenie kont i przeglądanie listy pracowników | Nie | Nie | Tak |
| Zmiana ról innych użytkowników | Nie | Nie | Tak |
| Blokowanie i odblokowywanie innych kont | Nie | Nie | Tak |
| Zmiana własnego hasła | Tak | Tak | Tak |

W **Ustawieniach → Konta pracowników** wybierz „Dodaj konto”, wpisz login i hasło początkowe oraz przypisz rolę. Aby zmienić uprawnienia, wybierz nową rolę na liście, kliknij „Zapisz rolę” i potwierdź. Blokada i zmiana roli kończą wszystkie sesje pracownika. Odblokowanie wymaga ponownego zalogowania. Blokada zachowuje dane warsztatu i historię napraw. Administrator nie może odebrać sobie uprawnień ani zablokować własnego konta.

W **Ustawieniach → Hasło** wpisz obecne hasło, podaj nowe i powtórz je. Zostaniesz zalogowany na bieżącym urządzeniu. Pozostałe sesje tego konta wygasną.

### Aktualizacja starszej bazy

Przed pierwszym uruchomieniem nowej wersji wykonaj `npm run backup`. Aplikacja automatycznie przenosi konta do tabeli `staff` bez zmiany haseł i ról. Login `pracownik` pozostaje doradcą. Jeśli starsza baza zawiera konta, ale nie ma administratora, uruchom lokalnie `npm run admin:init`. Polecenie tworzy konto `admin` i wyświetla jednorazowo losowe hasło początkowe. Zmień je po zalogowaniu. Polecenie pomija puste bazy i nie nadpisuje istniejącego administratora.

### Wersja produkcyjna

Po instalacji zależności wykonaj `npm run build`, następnie `npm start`. Jeśli port 3000 jest zajęty, użyj np. `npm start -- -p 3318` i otwórz odpowiedni port w przeglądarce. Na Windowsie z blokadą skryptów PowerShell polecenia można wywołać jako `npm.cmd` i `npx.cmd`. Sprawdzono na Node.js 22.14.0. Ta wersja Node wypisuje informację o eksperymentalnym module SQLite.

## Uruchomienie testów

```sh
npx playwright install chromium
npm run build
npm test
```

Port 3383 musi być wolny. Testy tworzą własną bazę w ignorowanym katalogu `test-results/`. Każde uruchomienie jest niezależne od danych demonstracyjnych. GitHub Actions wykonuje instalację, kompilację i testy przy push oraz pull request.

19 grudnia 2026 r. lokalnie przeszło **29 testów** wersji produkcyjnej. Obejmują wybór marki i zależnego modelu, edycję starszych nazw pojazdów, pełny cykl zlecenia, szybkie przejścia statusu, oznaczenie zaległego odbioru i anulowanie usunięcia, walidację po obu stronach, błędny JSON i brak zasobu, filtrowanie i paginację, skrót do zaległych odbiorów, wyszukiwanie z nagłówka, pusty pulpit, ponowienie po błędzie, aktywację i logowanie, blokadę stron i API, wylogowanie, cennik i edycję nazwy pracownika, preferencję powiadomień oraz ekran o szerokości 360 px. Osobny test zapisuje rekord w jednym procesie Node i odczytuje go w nowym procesie.

Testy kont sprawdzają uprawnienia w interfejsie i API, zmianę roli, blokadę i odblokowanie, zmianę własnego hasła dla trzech ról, unieważnienie sesji i migrację starszej bazy. Test importu pokazu sprawdza konto administratora i zachowanie danych po ponownym uruchomieniu. Pozostałe scenariusze obejmują rezerwacje i przyjęcie pojazdu, historię po zmianie klienta, decyzje i blokadę edycji po wydaniu, uprawnienia mechanika oraz równoczesne rozchody ostatniej sztuki. Test kopii odtwarza bazę do nowego pliku i porównuje liczbę napraw, stan magazynu i części przypisane do karty.

Po zbudowaniu aplikacji polecenie `node scripts/history-benchmark.mjs` uruchamia odrębny pomiar na tymczasowej bazie 10 000 napraw i 250 pojazdów. Pięć niezależnych sesji Chromium zalogowanych do konta doradcy otwiera po 20 historii pojazdu. Czas biegnie od kliknięcia wyniku do pojawienia się naprawy. W lokalnym przebiegu 9 grudnia 2026 r. 100 ze 100 wyników pojawiło się w 2 s, a 95. percentyl wyniósł 195 ms.

## Obieg naprawy

1. Doradca rejestruje klienta i auto w kartotekach lub wpisuje je przy przyjęciu. Numer rejestracyjny, zapisany bez spacji i bez rozróżnienia wielkości liter, identyfikuje auto; zleceniodawca pozostaje zapisany przy poszczególnej naprawie. Przy migracji starszych danych klienci o tej samej nazwie trafiają do wspólnej kartoteki.
2. W terminarzu doradca wybiera stanowisko i godziny. Wizytę można przełożyć, odwołać albo przekształcić w zlecenie, dopisując przebieg i termin odbioru.
3. Na karcie doradca zapisuje kolejne wersje zakresu, kwotę, datę i decyzję klienta. Mechanik wpisuje diagnozę, wykonane czynności i ewentualne oczekiwanie na część.
4. Magazyn przyjmuje dostawy. W imporcie każda linia ma format `NUMER-KATALOGOWY;ILOŚĆ`, bez nagłówka. Części muszą wcześniej istnieć w katalogu. Duplikat dokumentu lub błąd w dowolnym wierszu wycofuje cały import. Wydanie i zwrot zapisuje się na karcie naprawy. Części powierzone przez klienta i rzeczy w aucie mają osobne pola przy przyjęciu.
5. Doradca porównuje decyzje z wykonanymi pracami i wartością materiałów po zwrotach. Zatwierdzenie wydania zamyka kartę. Wydruk pozostaje dostępny także po zamknięciu.

## Bezpieczeństwo i trwałość

Polecenie `npm run backup` wykonuje spójną kopię bazy i sprawdza jej integralność. Domyślne miejsce to katalog `backups` obok pliku bazy. Polecenie `npm run backup -- ŚCIEŻKA_DO_NOWEGO_PLIKU` pozwala wskazać inny dysk. Mechanizm działa na żądanie. Aby odtworzyć dane, skopiuj wybraną kopię do nowego pliku, ustaw `DATABASE_PATH` na jego ścieżkę i uruchom ponownie aplikację. Kopia zawiera też dane klientów i kont, dlatego przechowuj ją prywatnie.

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
| PUT /api/settings/password | Zmiana własnego hasła. Wymaga pól `currentPassword` i `newPassword`. |
| GET /api/workshop/team | Tylko administrator. Zwraca loginy, role i stan blokady. |
| POST /api/workshop/team | Tylko administrator. Tworzy konto z loginem, hasłem i rolą (`mechanic`, `advisor`, `admin`). Domyślną rolą jest mechanik. |
| PATCH /api/workshop/team | Tylko administrator. Przyjmuje `login` oraz jedno z pól `role` lub `blocked` (wartość logiczna). |
| POST /api/session | Pierwsza aktywacja konta administratora z setup=true i password albo logowanie z login i password. Ustawia ciasteczko sesji. |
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
| /ustawienia | Zmień własne hasło lub wyloguj się. Doradca i administrator mogą zmienić własną nazwę i powiadomienia warsztatu. Administrator może zarządzać kontami. |
| /terminarz | Zaplanuj pracę stanowisk, przełóż lub odwołaj wizytę i przyjmij pojazd. |
| /kartoteki | Wyszukaj klienta lub pojazd i sprawdź historię napraw z przebiegiem. |
| /magazyn | Dodaj część, zaksięguj dostawę i sprawdź ostatnie ruchy. |
| /cennik | Porównaj przykładowe widełki robocizny dla wybranych usług w PLN. |

Kwoty w cenniku to szacunki demonstracyjne Pitlane. Przyjęto orientacyjne stawki robocizny spotykane w warszawskich warsztatach. [Avenor Cars](https://avenorcars.pl/cennik/) · [Serwis HESS](https://www.hess.com.pl/cennik/)

Przy projektowaniu terminarza, historii i obsługi dostaw wykorzystano publiczny opis [Integra Car 7](https://www.integra.com.pl/programy-dla-serwisow-i-warsztatow/samochodowych-integra-car-7/). Ewidencja rzeczy w aucie i części klienta ma odpowiednik w [F24 Workshop dla Firma2000](https://asco.com.pl/f24workshop/).

## Zrzuty ekranu

![Dyspozytornia z 27 przykładowymi zleceniami](docs/img/dyspozytornia.png)

![Mobilny rejestr zleceń](docs/img/telefon.png)

![Szacunkowe ceny robocizny](docs/img/cennik.png)

[Plan stanowisk](docs/img/terminarz.png) i [magazyn części](docs/img/magazyn.png) przedstawiają przykładową wizytę oraz przyjęcie dostawy.

Dodatkowe widoki pokazują [pustą dyspozytornię](docs/img/brak-zlecen.png), [ustawienia konta](docs/img/konto.png) i [panel administratora](docs/img/konta-pracownikow.png).
