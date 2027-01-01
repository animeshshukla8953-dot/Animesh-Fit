import { Welcome } from "./Plus";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  Dumbbell,
  Utensils,
  HeartPulse,
  CalendarCheck,
  Camera,
  ChartNoAxesCombined,
  Settings as SettingsIcon,
  Ellipsis,
  Shield,
  Menu,
  X,
  WifiOff,
  Activity,
} from "lucide-react";
import { useStore } from "./database/Store";
import { Dashboard, type Page } from "./features/dashboard/Dashboard";
import { Workouts } from "./features/workouts/Workouts";
import { Nutrition } from "./features/nutrition/Nutrition";
import { Recovery } from "./features/recovery/Recovery";
import { Habits } from "./features/habits/Habits";
import { Gallery } from "./features/gallery/Gallery";
import { Analytics } from "./features/analytics/Analytics";
import { Settings } from "./features/settings/Settings";
import { day } from "./utils/dates";
const nav = [
  { id: "dashboard", label: "Overview", short: "Home", icon: LayoutDashboard },
  { id: "workouts", label: "Workouts", short: "Train", icon: Dumbbell },
  { id: "nutrition", label: "Meal journal", short: "Meals", icon: Utensils },
  { id: "recovery", label: "Recovery", short: "Rest", icon: HeartPulse },
  { id: "habits", label: "Daily habits", short: "Habits", icon: CalendarCheck },
  { id: "gallery", label: "Milestone gallery", short: "Gallery", icon: Camera },
  {
    id: "analytics",
    label: "Analytics",
    short: "Stats",
    icon: ChartNoAxesCombined,
  },
  { id: "settings", label: "Settings", short: "Settings", icon: SettingsIcon },
] as const;
function readPage(): Page {
  const p = location.hash.slice(1);
  return nav.some((n) => n.id === p) ? (p as Page) : "dashboard";
}
export default function App() {
  const { data } = useStore(),
    [page, setPage] = useState<Page>(readPage),
    [date, setDate] = useState(day),
    [mobile, setMobile] = useState(false),
    [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const fn = () => {
      setPage(readPage());
      setMobile(false);
    };
    window.addEventListener("hashchange", fn);
    return () => window.removeEventListener("hashchange", fn);
  }, []);
  useEffect(() => {
    const fn = () => setOnline(navigator.onLine);
    window.addEventListener("online", fn);
    window.addEventListener("offline", fn);
    return () => {
      window.removeEventListener("online", fn);
      window.removeEventListener("offline", fn);
    };
  }, []);
  useEffect(() => {
    document.documentElement.dataset.theme = data.settings.theme;
    document
      .querySelector("meta[name=theme-color]")
      ?.setAttribute(
        "content",
        data.settings.theme === "dark" ? "#101113" : "#f4f2ed",
      );
  }, [data.settings.theme]);
  function navigate(p: Page) {
    setPage(p);
    location.hash = p;
    setMobile(false);
    window.scrollTo({ top: 0, behavior: "instant" });
  }
  const render = () => {
    switch (page) {
      case "dashboard":
        return <Dashboard date={date} setDate={setDate} navigate={navigate} />;
      case "workouts":
        return <Workouts date={date} />;
      case "nutrition":
        return <Nutrition date={date} setDate={setDate} />;
      case "recovery":
        return <Recovery date={date} setDate={setDate} />;
      case "habits":
        return <Habits date={date} setDate={setDate} />;
      case "gallery":
        return <Gallery date={date} />;
      case "analytics":
        return <Analytics date={date} setDate={setDate} />;
      case "settings":
        return <Settings />;
    }
  };
  useEffect(() => {
    document.title = data.settings.ready ? data.settings.name + " FIT" : "FIT";
    document.documentElement.dataset.accent = data.settings.accent || "Gold";
  }, [data.settings]);
  if (!data.settings.ready) return <Welcome />;
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button className="brand" onClick={() => navigate("dashboard")}>
          <span className="brand-symbol">
            {data.settings.name[0].toUpperCase()}F
          </span>
          <span>
            {data.settings.name.toUpperCase()} <b>FIT</b>
            <small>PERSONAL JOURNAL</small>
          </span>
        </button>
        <div className="nav-label">WORKSPACE</div>
        <nav className="main-nav">
          {nav.map((n) => (
            <button
              key={n.id}
              className={page === n.id ? "active" : ""}
              onClick={() => navigate(n.id)}
              aria-current={page === n.id ? "page" : undefined}
            >
              <n.icon size={20} />
              <span>{n.label}</span>
              {page === n.id && <i />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="privacy-card">
            <Shield size={20} />
            <div>
              <strong>Local & private</strong>
              <small>No account required</small>
            </div>
          </div>
          <div className="profile">
            <div className="avatar">{data.settings.name[0].toUpperCase()}</div>
            <div>
              <strong>{data.settings.name}</strong>
              <small>Personal workspace</small>
            </div>
            <button
              className="icon-button"
              aria-label="Account settings"
              onClick={() => navigate("settings")}
            >
              <SettingsIcon size={17} />
            </button>
          </div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="mobile-brand">
            <button className="brand" onClick={() => navigate("dashboard")}>
              <span className="brand-symbol">
                {data.settings.name[0].toUpperCase()}F
              </span>
              <span>
                {data.settings.name.toUpperCase()} <b>FIT</b>
              </span>
            </button>
          </div>
          <div className="breadcrumb">
            <Activity size={17} /> <span>My fitness journal</span>
            <span className="slash">/</span>
            <strong>{nav.find((n) => n.id === page)?.label}</strong>
          </div>
          <div className="top-status">
            <span className="status-pill">
              {online ? <span className="status-dot" /> : <WifiOff size={15} />}{" "}
              {online ? "Local storage" : "Offline"}
            </span>
            <button
              className="icon-button desktop-settings"
              title="Settings"
              aria-label="Open settings"
              onClick={() => navigate("settings")}
            >
              <SettingsIcon size={20} />
            </button>
            <button
              className="icon-button mobile-menu"
              aria-label="Open navigation"
              onClick={() => setMobile(!mobile)}
            >
              {mobile ? <X /> : <Menu />}
            </button>
          </div>
        </header>
        <main className="content" key={page}>
          {render()}
        </main>
        <footer className="app-footer">
          {data.settings.name.toUpperCase()} FIT <span>·</span> Your private
          fitness journal
        </footer>
      </div>
      <nav className="bottom-nav" aria-label="Mobile navigation">
        {nav.slice(0, 4).map((n) => (
          <button
            key={n.id}
            className={page === n.id ? "active" : ""}
            onClick={() => navigate(n.id)}
          >
            <n.icon size={21} />
            <span>{n.short}</span>
          </button>
        ))}
        <button
          className={
            mobile || nav.slice(4).some((n) => n.id === page) ? "active" : ""
          }
          onClick={() => setMobile(!mobile)}
        >
          <Ellipsis size={23} />
          <span>More</span>
        </button>
      </nav>
      {mobile && (
        <>
          <button
            className="menu-scrim"
            aria-label="Close navigation"
            onClick={() => setMobile(false)}
          />
          <div className="mobile-sheet">
            <div className="row justify">
              <strong>Navigate</strong>
              <button
                className="icon-button"
                aria-label="Close navigation"
                onClick={() => setMobile(false)}
              >
                <X size={20} />
              </button>
            </div>
            {nav.map((n) => (
              <button
                key={n.id}
                className={"sheet-link " + (page === n.id ? "active" : "")}
                onClick={() => navigate(n.id)}
              >
                <n.icon size={20} />
                {n.label}
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
