"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import {
  LayoutDashboard,
  ClipboardList,
  Settings2,
  PanelLeft,
  ChevronRight,
  CalendarDays,
  UserRound,
  BookOpen,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useResource } from "@/lib/client";
const links = [
  ["/", "Dyspozytornia", LayoutDashboard],
  ["/zlecenia", "Zlecenia", ClipboardList],
  ["/cennik", "Cennik usług", BookOpen],
  ["/ustawienia", "Ustawienia", Settings2],
];
function Brand() {
  return (
    <Link href="/" className="brand" aria-label="Pitlane — strona główna">
      <span className="brandmark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>{" "}
      PITLANE
    </Link>
  );
}
function Nav({ path, close }) {
  return (
    <nav aria-label="Menu główne">
      {links.map(([href, label, Icon]) => {
        const active = href === "/" ? path === "/" : path.startsWith(href);
        return (
          <Link
            key={href}
            href={href}
            onClick={close}
            className={active ? "active" : ""}
            aria-current={active ? "page" : undefined}
          >
            <Icon size={18} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
export default function Shell({ children }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const settings = useResource("/api/settings");
  const account = settings.data?.account;
  const label =
    links.find(([href]) => href !== "/" && path.startsWith(href))?.[1] ||
    "Dyspozytornia";
  const [date, setDate] = useState("");
  useEffect(() => {
    setDate(
      new Date().toLocaleDateString("pl-PL", {
        day: "2-digit",
        month: "long",
        year: "numeric",
      }),
    );
  }, []);
  const reload = settings.reload;
  useEffect(() => {
    const fn = () => reload();
    window.addEventListener("pitlane-settings", fn);
    return () => window.removeEventListener("pitlane-settings", fn);
  }, []);
  return (
    <div className="shell">
      <a href="#main" className="skip">
        Przejdź do treści
      </a>
      <aside className="rail">
        <Brand />
        <Nav path={path} />
        <div className="workshop">
          <UserRound size={24} />
          <div>
            <strong>{account?.name || "Pracownik"}</strong>
            <small>Konto pracownika</small>
          </div>
        </div>
      </aside>
      <div className="work">
        <header className="top">
          <div className="crumb">
            <Sheet open={open} onOpenChange={setOpen}>
              <SheetTrigger asChild>
                <button className="mobile-menu" aria-label="Otwórz menu">
                  <PanelLeft size={20} />
                </button>
              </SheetTrigger>
              <SheetContent side="left" aria-describedby={undefined}>
                <SheetTitle className="visually-hidden">
                  Menu warsztatu
                </SheetTitle>
                <Brand />
                <Nav path={path} close={() => setOpen(false)} />
              </SheetContent>
            </Sheet>
            <span>Warsztat</span>
            <ChevronRight size={14} />
            <b>{label}</b>
          </div>
          <span className="date">
            <CalendarDays size={15} />
            {date}
          </span>
        </header>
        <main id="main" className="content">
          {children}
        </main>
      </div>
    </div>
  );
}
