# Zgłoszenie tematu
**Pitlane — dyspozytornia serwisu samochodowego**

Aplikacja wspiera osobę przyjmującą samochody w niezależnym warsztacie. Dyspozytor rejestruje pojazd, opisuje usterkę, ustala termin odbioru i wycenę. Mechanik może uzupełnić notatki oraz zmienić status naprawy. Dyspozytornia pokazuje obciążenie warsztatu i liczbę przyjęć z ostatniego tygodnia.

**Rodzaj:** aplikacja webowa. **Zasób CRUD:** zlecenie serwisowe z danymi pojazdu, klienta, usługi, terminu, kosztu i statusu.

| Kategoria | Wybór i uzasadnienie |
|---|---|
| A — aplikacja | Next.js zapewnia strony i endpointy REST w jednym projekcie, więc zmiana statusu może od razu trafić z formularza do tej samej aplikacji serwerowej. |
| B — interfejs | Bootstrap pozwala ułożyć pola parami na komputerze i w jednej kolumnie na telefonie przy użyciu tej samej struktury formularza. |
| C — testy | Playwright prowadzi prawdziwą przeglądarkę przez przyjęcie, edycję i wydanie pojazdu oraz umożliwia bezpośrednią kontrolę odpowiedzi HTTP. |

**Link do repozytorium:** [uzupełnij adresem udostępnionego repozytorium przed zgłoszeniem w Moodle].
