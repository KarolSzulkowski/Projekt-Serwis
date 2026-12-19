# Pokaz Pitlane · 10 minut
Otwórz wersję produkcyjną po `npm run demo`, `npm run build` i `npm start`. W drugim terminalu ustaw katalog projektu. Testy korzystają z osobnej bazy i portu 3383. Do pokazu używaj fikcyjnych danych.

| Czas | Co pokazać |
|---|---|
| 0:00–1:00 | Zaloguj się jako administrator i otwórz dyspozytornię. Wyjaśnij, kto przyjmuje pojazdy i co oznaczają „Otwarte zlecenia”. To suma trzech statusów przed wydaniem pojazdu. Słupki liczą zlecenia według daty utworzenia. Kliknij „Po terminie odbioru”, aby przejść do listy zaległych odbiorów. |
| 1:00–2:30 | Kliknij „Nowe zlecenie”, spróbuj zapisać pusty formularz. Następnie wybierz markę Toyota i model Yaris. Wpisz WA DEMO, Anna Kot, „Wymiana oleju” i 345,67 zł. Zapisz i wskaż indywidualny numer w adresie karty. |
| 2:30–4:00 | Zmień status na „Do odbioru”. Wróć do rejestru, wyszukaj WA DEMO i otwórz kartę ponownie. Przy usuwaniu najpierw anuluj, następnie potwierdź i pokaż odświeżoną listę. |
| 4:00–5:00 | Otwórz cennik i wskaż zakres robocizny za wymianę oleju. W ustawieniach pokaż sekcję „Konta pracowników”. Utwórz testowe konto mechanika, zmień rolę na doradcę i zademonstruj blokowanie oraz odblokowywanie konta. Na wąskim ekranie otwórz menu i ukaż długi opis usterki. |
| 5:00–6:00 | Uruchom `npm test`. Otwórz test pełnego cyklu zlecenia w `tests/pitlane.spec.js`. Wskaż asercję kwoty w groszach i odpowiedź 404 po usunięciu. |
| 6:00–8:00 | W README omów tabelę frameworków. Otwórz handler PUT, funkcję walidacji oraz komponent formularza i prześledź jedną zmianę statusu aż do zapisu w SQLite. |
| 8:00–10:00 | Pytania prowadzącego. Miej otwarte pliki wskazane poniżej. |

## Pytania do przećwiczenia

- **Gdzie działa walidacja?** `lib/model.js` eksportuje reguły wspólne dla formularza i API. W `components/Order.jsx` błędy zatrzymują wysłanie i opisują pola. Handler w `app/api/orders/[id]/route.js` sprawdza dane ponownie, ponieważ dowolny klient HTTP może ominąć formularz.
- **Dlaczego grosze?** Użytkownik podaje 345,67 zł. Formularz zamienia wartość na liczbę całkowitą 34567. API odrzuca ułamkowe grosze, a SQLite przechowuje kwotę jako INTEGER.
- **Co dzieje się po restarcie?** `lib/db.js` otwiera plik wskazany przez DATABASE_PATH. Po zakończeniu procesu kolejny proces otwiera ten sam plik. Test trwałości sprawdza dokładnie tę granicę.
- **Jak UI odzyskuje dane po błędzie?** Hook `useResource` w `lib/client.js` zapamiętuje stan odpowiedzi. Przycisk ponowienia uruchamia następne żądanie, a AbortController anuluje stare pobranie przy zmianie filtra lub strony.
- **Czym różnią się narzędzia?** Next.js organizuje routing i wywołuje funkcje obsługi żądań. React dostarcza komponenty i stan. Bootstrap dostarcza siatkę i klasy UI. Playwright uruchamia testy w przeglądarce i potrafi też wysłać żądanie HTTP.
- **Który kod działa w przeglądarce?** Strona szczegółów odczytuje parametry trasy na serwerze i przekazuje id do klienckiego OrderView. Komponenty z dyrektywą `use client` mogą obsługiwać kliknięcia i stan. SQLite jest otwierane w kodzie serwerowym.
- **Jak chronione są dane?** Zapytania SQL wiążą parametry. Pliki konfiguracyjne środowiska i baza są pomijane przez Git. Aplikacja jest przeznaczona do lokalnego pokazu, a sesja zalogowanego pracownika chroni dostęp do stron i API. Wskaż kontrolę w `lib/auth.js`.
- **Co jest źródłem komponentów?** Importy React Bits i shadcn/ui mają wskazane źródła w plikach. Repozytorium zawiera ich licencje w `licenses/`. Kod i materiały projektu przygotowano z pomocą Codex.
