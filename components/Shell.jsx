"use client";
import { Identity } from "./Identity";
import { ContactRound, Boxes } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import {
  LayoutDashboard,
  ClipboardList,
  Settings2,
  PanelLeft,
  ChevronRight,
  CalendarDays,
  BookOpen,
  Search,
  Warehouse,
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
  ["/terminarz", "Terminarz", CalendarDays],
  ["/kartoteki", "Kartoteki", ContactRound],
  ["/magazyn", "Magazyn", Boxes],
  ["/cennik", "Cennik usług", BookOpen],
  ["/ustawienia", "Ustawienia", Settings2],
];
function Brand({ onClick }) {
  return (
    <Link
      href="/"
      onClick={onClick}
      className="brand"
      aria-label="Pitlane — strona główna"
    >
      <span className="brandmark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      Pitlane
    </Link>
  );
}
function Nav({ path, close }) {
  return (
    <nav className="workspace-nav" aria-label="Menu główne">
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
            <Icon size={19} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}
function QuickSearch() {
  const router = useRouter();
  const input = useRef(null);
  const [q, setQ] = useState("");
  useEffect(() => {
    function focusSearch(e) {
      if (
        e.key !== "/" ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.target.closest?.("input,textarea,select,[contenteditable=true]") ||
        !input.current?.offsetWidth
      )
        return;
      e.preventDefault();
      input.current.focus();
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);
  return (
    <form
      role="search"
      className="quick-search"
      onSubmit={(e) => {
        e.preventDefault();
        router.push("/zlecenia?" + new URLSearchParams({ q: q.trim() }));
      }}
    >
      <Search size={16} aria-hidden="true" />
      <input
        ref={input}
        value={q}
        onChange={(e) => setQ(e.target.value)}
        aria-label="Przeszukaj rejestr"
        placeholder="Wyszukaj w zleceniach"
        type="search"
      />
      <kbd aria-hidden="true">/</kbd>
    </form>
  );
}
export default function Shell({ children, staff }) {
  const { login, role } = staff;
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const settings = useResource("/api/settings");
  const name =
    login === "pracownik" ? settings.data?.account?.name || "Pracownik" : login;
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((s) => Array.from(s)[0])
    .join("")
    .toLocaleUpperCase("pl");
  const label =
    links.find(([href]) => href !== "/" && path.startsWith(href))?.[1] ||
    "Dyspozytornia";
  const [date, setDate] = useState("");
  useEffect(() => {
    setDate(
      new Date().toLocaleDateString("pl-PL", {
        weekday: "short",
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
    );
  }, [path]);
  const reload = settings.reload;
  useEffect(() => {
    const fn = () => reload();
    window.addEventListener("pitlane-settings", fn);
    return () => window.removeEventListener("pitlane-settings", fn);
  }, []);
  const account = (
    <Link
      className="rail-account"
      href="/ustawienia"
      onClick={() => setOpen(false)}
      aria-label="Ustawienia konta pracownika"
    >
      <span className="avatar">{initials}</span>
      <span className="identity">
        <strong>{name}</strong>
        <small>
          {role === "admin"
            ? "Administrator"
            : role === "advisor"
              ? "Doradca serwisowy"
              : "Mechanik"}
        </small>
      </span>
      <ChevronRight size={15} />
    </Link>
  );
  return (
    <div className="shell">
      <a href="#main" className="skip">
        Przejdź do treści
      </a>
      <aside className="rail">
        <Brand />
        <Nav path={path} />
        {account}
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
              <SheetContent
                side="left"
                className="work-drawer"
                aria-describedby={undefined}
              >
                <SheetTitle className="visually-hidden">
                  Menu warsztatu
                </SheetTitle>
                <Brand onClick={() => setOpen(false)} />
                <Nav path={path} close={() => setOpen(false)} />
                {account}
              </SheetContent>
            </Sheet>
            <Warehouse size={16} className="crumb-icon" />
            <span>Warsztat</span>
            <ChevronRight size={13} />
            <b>{label}</b>
          </div>
          <div className="top-tools">
            {path !== "/zlecenia" && <QuickSearch key={path} />}
            <span className="date">
              <CalendarDays size={16} />
              {date}
            </span>
          </div>
        </header>
        <main id="main" className="content">
          <Identity.Provider value={staff}>{children}</Identity.Provider>
        </main>
      </div>
    </div>
  );
}
