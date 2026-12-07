# Pitlane — zasady interfejsu serwisu samochodowego

## Kierunek techniczny

Punktem odniesienia dla identyfikacji jest tablica dyspozytora warsztatu. Z kilku kroków widać liczbę otwartych napraw. Z bliska można odczytać numer zlecenia, termin odbioru i kwotę. Nazwę auta i opis usterki wyrównujemy do lewej, a kwoty do prawej z cyframi tabelarycznymi. Bursztyn kieruje wzrok na czynność lub pozycję wymagającą uwagi.

## Audyt repozytorium

W chwili audytu `package.json` zawiera Next.js 16.5.0, React 19.3.1, Bootstrap 5.3.9, Lucide React i lokalny pakiet DM Sans. `jsconfig.json` mapuje `@/*` na katalog główny. Repozytorium jest na etapie konfiguracji. Brakuje plików komponentów aplikacji, `globals.css`, konfiguracji Tailwind oraz `components.json`. Poniższe ścieżki shadcn/ui i React Bits są docelowymi ścieżkami importu.

## Typografia i rytm

| Token | Krój | Zastosowanie |
|---|---|---|
| `--font-display` | Barlow Condensed | Nagłówek lub najważniejszy wynik w wadze 800. Duża liczba pomocnicza w wadze 200. |
| `--font-body` | DM Sans | Opisy napraw, etykiety, formularze i treść komunikatów. Waga 400 dla tekstu ciągłego. |
| `--font-mono` | IBM Plex Mono | Rejestracje, numery zleceń, godziny i kwoty. Cyfry tabelaryczne. |

Odstępy są wielokrotnością 8 px. Podstawowa para wielkości to 16 i 48 px, ze skokiem 3×. Nagłówki mniejszych sekcji zachowują 16 px i zyskują wagę 800 oraz większy odstęp nad sekcją. Cienkie znaki rezerwujemy dla dużych liczb. Wszystkie kroje muszą obsługiwać polskie znaki i ładować się lokalnie. Zakazane rodziny to Inter, Roboto, Open Sans, Arial i system-ui.

## Paleta

| Token CSS | Wartość | Rola |
|---|---|---|
| `--pit-ink` | `#102A2A` | Dominujący ciemny petrol. Tło obszaru roboczego i tekst na bursztynie. |
| `--pit-signal` | `#FFC247` | Jedyny akcent. Główna akcja, fokus klawiatury, aktywny pomiar. |
| `--pit-overdue` | `#FF9494` | Przekroczony termin odbioru otwartego zlecenia, z tekstem „Po terminie”. |
| `--pit-paper` | `#F3F0E7` | Neutralny jasny tekst i etykiety na ciemnym tle. |

Komponenty pobierają kolory ze zmiennych CSS. Drugorzędny tekst, linie i nieaktywne powierzchnie powstają przez mieszanie neutralnego tekstu z tłem. Delikatna podziałka może prowadzić oko wzdłuż osi wykresu. Obszary formularzy i tabele mają spokojne tło. Błędy, stan zapisu i statusy napraw mają własne etykiety oraz rozróżnialne znaki. Fokus musi być widoczny także na bursztynowym przycisku.

Wykluczone są fioletowe i indygo gradienty na bieli, trzy zaokrąglone karty w rzędzie, wyśrodkowany hero z trzema kartami oraz seryjne cienie o kryciu 0,1. Hierarchię budujemy typografią, wyrównaniem i odstępami. Cienka linia ma uzasadnienie tam, gdzie pomaga śledzić dane w tabeli.

## Układ i referencje

Dashboard i ustawienia wymagają dwóch referencji. W wiadomości są miejsca do ich wklejenia. Po otrzymaniu wzorców należy odczytać strukturę nawigacji bocznej i górnej, gęstość paneli, wysokość wierszy oraz relacje między nagłówkami i danymi. Zachowujemy te relacje w wybranych krojach i kolorach Pitlane. Do czasu otrzymania wzorców wymiary układu pozostają otwarte.

Na telefonie nawigacja ma być dostępna z klawiatury i dotyku. Kolejność informacji w zleceniu pozostaje czytelna po zmianie szerokości. Długi opis zawija się, a akcje zachowują widoczne etykiety. Przy szerokości 360 px cała strona powinna mieścić się w oknie.

## Komponenty i sposób użycia

| Zadanie | Import lub źródło |
|---|---|
| Responsywna siatka i odstępy | `bootstrap/dist/css/bootstrap.min.css`, import raz w głównym layoucie. Tokeny Pitlane nadpisują motyw. |
| Ikony akcji | Nazwane importy z `lucide-react`. Przycisk z samą ikoną wymaga nazwy dostępnej dla czytnika. |
| Przyciski i pola formularza | shadcn/ui, docelowo `@/components/ui/button`, `@/components/ui/field`, `@/components/ui/input`, `@/components/ui/switch`. Wspólne pola dla formularzy zleceń i ustawień. |
| Potwierdzenie, nawigacja mobilna i ładowanie | shadcn/ui, docelowo `@/components/ui/alert-dialog`, `@/components/ui/sheet`, `@/components/ui/skeleton`. |
| Licznik przy pierwszym załadowaniu danych | React Bits, docelowo `@/components/react-bits/CountUp`, wariant React z CSS. [Count Up](https://reactbits.dev/text-animations/count-up) |

Przed budową każdego widoku przeczytaj ten plik i sprawdź dostępne komponenty. Każdy nowy komponent współdzielony wpisz tutaj pod jego rzeczywistą ścieżką. Zachowaj obsługę fokusu, Escape i powrotu do przycisku otwierającego w oknach dialogowych. [Alert Dialog](https://ui.shadcn.com/docs/components/base/alert-dialog)

## Ruch

W implementacji przyjęto pasek górny 64 px i boczną nawigację 224 px na szerokim ekranie. Po akceptacji kierunku projekt nie otrzymał zewnętrznych referencji. Zrzuty w `docs/img` dokumentują przyjęty układ. Wszystkie ścieżki prymitywów z tabeli powyżej istnieją w repozytorium. `@/components/Common` udostępnia FormField, Confirm, OrdersTable, Status, Empty, Loading i Failure. Nawigację współdzielą strony opakowane przez `@/components/Shell`.

Jedna sekwencja przy pierwszym pokazaniu danych. Nagłówek i pomiar pojawiają się przed rejestrem, w odstępie 80 ms. React Bits animuje jeden wynik. Zmiana filtra i zapis formularza zachowują stabilną pozycję treści. Przy `prefers-reduced-motion` od razu pokazujemy końcową wartość. Czytnik ekranu otrzymuje wynik raz.

## Stany do zaprojektowania i sprawdzenia

- **Analityka.** Szkielet odwzorowuje wczytywane wiersze. Brak zleceń daje akcję „Dodaj pierwsze zlecenie”. Pusty wynik filtrowania umożliwia wyczyszczenie filtrów. Błąd pobierania daje akcję „Spróbuj ponownie”. Jeden rekord demonstracyjny zawiera opis „Drgania kierownicy przy hamowaniu po rozgrzaniu układu — kontrola bicia tarcz przedniej osi i prowadnic zacisków”. Sprawdzamy go również na telefonie.
- **Ustawienia.** Konto pracownika zawiera nazwę wyświetlaną, stały login i przycisk wylogowania. Druga sekcja steruje powiadomieniami. Podczas zapisu przycisk pokazuje „Zapisywanie…”, a sukces pojawia się po potwierdzeniu serwera.
- **Cennik usług.** Lista grupuje usługi według rodzaju naprawy. Przy każdej usłudze podaj jednostkę i zakres cen brutto za robociznę. Kwoty są wyrównane do prawej.
- **Logowanie.** Formularz aktywacji wymaga powtórzenia hasła. Kolejne logowania używają loginu i hasła.
- **Materiał do odbioru.** Z uruchomionej aplikacji zapisz widok dyspozytorni na komputerze i telefonie, cennik oraz ustawienia pracownika.
