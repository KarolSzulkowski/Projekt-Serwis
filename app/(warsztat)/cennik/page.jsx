import { PageTitle } from "@/components/Common";
import "@/components/account.css";
const groups = [
  [
    "Obsługa okresowa",
    [
      ["Wymiana oleju silnikowego i filtra", "Silnik spalinowy", 100, 200],
      ["Wymiana filtra kabinowego", "Jeden filtr", 40, 100],
      ["Wymiana oleju w skrzyni manualnej", "Jedna skrzynia", 80, 180],
    ],
  ],
  [
    "Hamulce i zawieszenie",
    [
      ["Wymiana klocków hamulcowych", "Jedna oś", 150, 250],
      ["Wymiana tarcz i klocków", "Jedna oś", 280, 450],
      ["Wymiana końcówki drążka", "Jedna strona, bez geometrii", 80, 150],
    ],
  ],
  [
    "Diagnostyka",
    [
      ["Diagnostyka komputerowa", "Odczyt i omówienie kodów błędów", 100, 200],
      ["Kontrola zawieszenia", "Sprawdzenie luzów na obu osiach", 80, 160],
    ],
  ],
];
export default function Page() {
  return (
    <>
      <PageTitle title="Cennik usług" />
      <p className="price-intro">
        Orientacyjne ceny brutto za robociznę. Części i materiały wyceniane są
        osobno. Ostateczna kwota zależy od modelu auta i zakresu naprawy.
      </p>
      {groups.map(([group, items]) => (
        <section className="price-group" key={group}>
          <h2>{group}</h2>
          <dl>
            {items.map(([name, unit, min, max]) => (
              <div key={name}>
                <dt>
                  {name}
                  <small>{unit}</small>
                </dt>
                <dd>
                  {min}–{max} zł
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </>
  );
}
