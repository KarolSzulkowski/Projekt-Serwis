# Pitlane · Serwis samochodowy
Aplikacja webowa dla dyspozytora niezależnego warsztatu. Dyspozytor przyjmuje samochód, zapisuje usterkę, szacuje koszt i wskazuje termin odbioru. Rejestr pozwala śledzić przebieg naprawy od przyjęcia po wydanie pojazdu. Dane trafiają do lokalnej bazy SQLite.

## Uruchomienie
Wymagany Node.js od 22.14 z modułem node:sqlite i npm. W katalogu projektu wykonaj kolejno:
```powershell
npm ci
Copy-Item .env.example .env
npm run demo
npm run dev
```
Na Linux/macOS użyj `cp .env.example .env`. Otwórz http://127.0.0.1:3000. Opcjonalny import demo dodaje fikcyjne zlecenia tylko do pustej bazy. Zmienna `DATABASE_PATH` określa plik SQLite (domyślnie `./data/pitlane.sqlite`). Katalog tworzy się automatycznie. Lokalna aplikacja nasłuchuje na interfejsie pętli zwrotnej.

## API
| Metoda i ścieżka | Zastosowanie |
|---|---|
| GET /api/orders | Lista od najnowszego numeru. Parametry q, status, page (od 1), size (1–100). Zwraca items, total, page, size. |
| POST /api/orders | Tworzy zlecenie, zwraca rekord, 201 i Location. |
| GET /api/orders/[id] | Szczegóły zlecenia, 200 albo 404. |
| PUT /api/orders/[id] | Zastępuje komplet edytowalnych pól zlecenia, 200. |
| DELETE /api/orders/[id] | Usuwa zlecenie, 204. |
| GET /api/overview | Liczebność statusów, przyjęcia z siedmiu dni, ostatnie zlecenia i ustawienia. |
| GET /api/settings | Dane konta, rozliczeń i preferencje. |
| PUT /api/settings/[section] | Zapis sekcji account (name, workshop), billing (company, address, email) lub notifications (pickup jako boolean). |
| DELETE /api/settings/billing | Czyści dane do faktur, 204. |

Przykład żądania do pustej bazy, metoda `POST /api/orders`, nagłówek `Content-Type: application/json`:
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
| / | Sprawdź liczbę otwartych napraw, przyjęcia z siedmiu dni i pięć ostatnich zleceń. Kliknij status, aby otworzyć przefiltrowany rejestr. |
| /zlecenia | Wyszukuj po numerze, pojeździe, rejestracji, kliencie lub usłudze. Filtruj według statusu i przechodź między stronami. |
| /zlecenia/nowe | Przyjmij pojazd, ustal wycenę i termin. |
| /zlecenia/[id] | Zobacz kartę naprawy, notatki i wycenę. Usunięcie wymaga potwierdzenia. |
| /zlecenia/[id]/edycja | Zmień zakres usługi, koszt, termin lub status. |
| /ustawienia | Zapisz nazwę użytkownika i warsztatu, dane do faktur oraz widoczność powiadomienia na pulpicie. Strefa niebezpieczna pozwala usunąć zapisane dane rozliczeniowe. |

## Zrzuty ekranu

![Dyspozytornia z dwunastoma fikcyjnymi zleceniami](docs/img/dyspozytornia.png)

![Rejestr na telefonie, z długim opisem usterki](docs/img/telefon.png)

![Walidacja adresu do faktur](docs/img/walidacja.png)

Dodatkowe widoki pokazują [pustą dyspozytornię](docs/img/brak-zlecen.png) i [zapisane rozliczenia](docs/img/rozliczenia.png).
