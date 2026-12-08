# Pitlane · interfejs stanowiska serwisowego

## Układ i hierarchia

Panel ma jasny obszar roboczy i stałą, ciemną nawigację. Pracownik przechodzi między dyspozytornią, zleceniami, cennikiem i ustawieniami. Na telefonie te same miejsca udostępnia wysuwane menu. Nazwa zalogowanego pracownika prowadzi do ustawień konta. Globalne wyszukiwanie na komputerze otwiera rejestr z wpisaną frazą. Klawisz / ustawia fokus w wyszukiwarce.

Najważniejszą akcję widoku wyróżnia kobaltowy przycisk. Status naprawy zawsze ma etykietę tekstową. Przeterminowane otwarte zlecenie ma czerwone oznaczenie „Po terminie”. Na dyspozytorni liczby i wykresy pochodzą z bazy danych warsztatu.

## Kolory i typografia

| Token | Wartość | Rola |
|---|---|---|
| `--pit-ink` | `#183638` | Ciemny tekst |
| `--pit-signal` | `#2856C9` | Główna akcja i nawigacja po danych |
| `--floor` | `#F5F6F4` | Tło przestrzeni roboczej |
| `--surface` | `#FFFFFF` | Formularze, tabele, panele |
| `--side` | `#172F33` | Nawigacja boczna |
| `--pit-overdue` | `#B42335` | Przekroczony termin odbioru |

DM Sans służy do czytania, nawigacji i tytułów. IBM Plex Mono wyróżnia dane techniczne i identyfikatory. Stosuj cyfry tabelaryczne tam, gdzie wartości są porównywane w kolumnie. Białe powierzchnie oddzielają grupy robocze, a odstęp i krój pisma wyznaczają hierarchię. Zdjęcie wnętrza warsztatu na ekranie logowania to lokalny plik `public/warsztat.jpg`, wygenerowany w ImageGen.

## Rytm stanowiska pracy

Podstawowa jednostka odstępu ma 8 px. Grupuj powiązane dane co 8 px, oddzielaj sekcje odstępem 16 lub 24 px. Tytuły i główne liczniki mają skalę około trzykrotnie większą od etykiet. Unikaj fontów Inter, Roboto, Open Sans, Arial i system-ui, fioletowych gradientów, trzech jednakowych kart w szeregu i cieni jako domyślnego sposobu oddzielania treści.

## Komponenty projektu

- `@/components/Shell` obsługuje nawigację, nagłówek, wyszukiwanie i skrót do konta.
- `@/components/Common` udostępnia tabelę zleceń, status, termin odbioru, nagłówek strony, pola formularzy i potwierdzenia.
- Prymitywy shadcn/ui w `@/components/ui` zapewniają pola, przyciski, przełączniki, szkielety i okna dialogowe. Formularz zlecenia używa siatki Bootstrap.
- Animowany licznik pochodzi z `@/components/react-bits/CountUp`. Przy ograniczonym ruchu pokazuj od razu wartość końcową.

## Kontrola widoków

Sprawdź komputer i ekran o szerokości 360 px, obsługę klawiaturą, długie nazwy oraz stany ładowania, błędu i braku wyników. Rejestr musi zachować filtrowanie, sortowanie i paginację. W zleceniu sprawdź każdy etap naprawy, wycenę, edycję i potwierdzenie usunięcia. Na ekranie konta zachowaj walidację, potwierdzenie zapisu i wylogowanie. W cenniku utrzymaj jednostkę rozliczenia i zakres cen brutto przy każdej usłudze.
