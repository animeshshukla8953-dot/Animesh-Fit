import { useEffect, useRef, useState } from "react";
import {
  Download,
  Upload,
  Shield,
  Smartphone,
  Database,
  Sun,
  Moon,
  Trash2,
} from "lucide-react";
import { useStore } from "../../database/Store";
import { Extras } from "../../Plus";
import { freshData } from "../../database/db";
import { settingsSchema } from "../../database/schema";
import { makeCSV, download, parseBackup } from "../../utils/export";
import { day } from "../../utils/dates";
import { Heading, Panel, Field } from "../../components/ui";
interface InstallEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
}
let installEvent: InstallEvent | null = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installEvent = e as InstallEvent;
  window.dispatchEvent(new Event("fit-install-ready"));
});
window.addEventListener("appinstalled", () => {
  installEvent = null;
  window.dispatchEvent(new Event("fit-install-ready"));
});
export function Settings() {
  const { data, update, notify } = useStore(),
    [s, setS] = useState(data.settings),
    [available, setAvailable] = useState(!!installEvent),
    [offline, setOffline] = useState(false),
    [persisted, setPersisted] = useState<boolean | null>(null),
    [busy, setBusy] = useState(false),
    fileRef = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const fn = () => setAvailable(!!installEvent);
    window.addEventListener("fit-install-ready", fn);
    if (import.meta.env.PROD && "serviceWorker" in navigator)
      navigator.serviceWorker.ready
        .then(() => setOffline(true))
        .catch(() => {});
    navigator.storage
      ?.persisted?.()
      .then(setPersisted)
      .catch(() => {});
    return () => window.removeEventListener("fit-install-ready", fn);
  }, []);
  useEffect(() => setS(data.settings), [data.settings]);
  async function restore(file: File) {
    setBusy(true);
    try {
      const parsed = await parseBackup(file);
      if (
        confirm(
          "Replace all current local records and settings with this backup? Export your current data first if needed.",
        )
      )
        await update(() => parsed, "Backup restored");
    } catch (e) {
      notify(
        "Invalid backup: " +
          (e instanceof Error ? e.message : "Unable to read file"),
      );
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }
  return (
    <>
      <Heading
        title="Settings"
        description="Your data, preferences and installation controls."
      />
      <Extras />
      <div className="two-col">
        <Panel title="Profile & preferences">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const v = settingsSchema.safeParse(s);
              if (!v.success) {
                notify(v.error.issues[0].message);
                return;
              }
              await update(
                (d) => ({ ...d, settings: v.data }),
                "Preferences saved",
              );
            }}
          >
            <Field label="Display name">
              <input
                required
                maxLength={120}
                value={s.name}
                onChange={(e) => setS({ ...s, name: e.target.value })}
              />
            </Field>
            <Field label="Height in cm (optional)"><input type="number" inputMode="decimal" min="0.1" max="300" step="0.1" value={s.heightCm??""} onChange={e=>setS({...s,heightCm:e.target.value?Number(e.target.value):undefined})}/></Field><Field label="Diet preference">
              <input
                required
                maxLength={120}
                value={s.diet}
                onChange={(e) => setS({ ...s, diet: e.target.value })}
              />
            </Field>
            <Field label="Calendar starts on">
              <select
                value={s.weekStart}
                onChange={(e) =>
                  setS({
                    ...s,
                    weekStart: e.target.value as typeof s.weekStart,
                  })
                }
              >
                <option value="monday">Monday</option>
                <option value="sunday">Sunday</option>
              </select>
            </Field>
            <button className="primary">Save preferences</button>
          </form>
        </Panel>
        <Panel title="Appearance">
          <p className="muted">Choose the theme that works for you.</p>
          <div className="theme-options">
            {(["dark", "light"] as const).map((t) => (
              <button
                key={t}
                className={
                  "theme-option " + (data.settings.theme === t ? "chosen" : "")
                }
                onClick={() =>
                  void update(
                    (d) => ({ ...d, settings: { ...d.settings, theme: t } }),
                    "Theme updated",
                  )
                }
              >
                <div className={"theme-preview " + t}>
                  <span />
                  <span />
                  <span />
                </div>
                <span>
                  {t === "dark" ? <Moon size={17} /> : <Sun size={17} />}{" "}
                  {t === "dark" ? "Dark" : "Light"}
                </span>
              </button>
            ))}
          </div>
        </Panel>
      </div>
      <Panel
        title="Backup & restore"
        subtitle="Everything including your saved photos and routines"
      >
        <div className="callout">
          <Shield size={20} />
          <p>
            Your data is saved in this browser on this device. Uninstalling or
            clearing site storage may delete it. Keep backups somewhere private;
            backups are not encrypted.
          </p>
        </div>
        <div className="action-grid">
          <button
            className="secondary"
            onClick={() =>
              download(
                "animesh-fit-backup-" + day() + ".json",
                JSON.stringify(data, null, 2),
                "application/json",
              )
            }
          >
            <Download size={18} /> Download JSON backup
          </button>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => fileRef.current?.click()}
          >
            <Upload size={18} />{" "}
            {busy ? "Checking backup…" : "Restore JSON backup"}
          </button>
          <input
            hidden
            ref={fileRef}
            type="file"
            accept=".json,application/json"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void restore(f);
            }}
          />
        </div>
        <div className="row justify">
          <div className="muted small">
            Persistent browser storage:{" "}
            {persisted === null
              ? "Not checked"
              : persisted
                ? "Granted"
                : "Not granted"}
          </div>
          <button
            className="text-button"
            onClick={async () => {
              try {
                if (!navigator.storage?.persist) {
                  notify("Persistent storage is not supported here.");
                  return;
                }
                const granted = await navigator.storage.persist();
                setPersisted(granted);
                notify(
                  granted
                    ? "Persistent storage granted"
                    : "Browser did not grant persistent storage. Keep backups.",
                );
              } catch {
                notify("Could not request persistent storage.");
              }
            }}
          >
            <Database size={16} /> Request persistent storage
          </button>
        </div>
      </Panel>
      <Panel
        title="CSV exports"
        subtitle="Open exported records in Excel or Google Sheets"
      >
        <div className="action-grid">
          {(["workouts", "meals", "recovery"] as const).map((type) => (
            <button
              className="secondary"
              key={type}
              onClick={() =>
                download(
                  "animesh-fit-" + type + "-" + day() + ".csv",
                  "\uFEFF" + makeCSV(data, type),
                  "text/csv;charset=utf-8",
                )
              }
            >
              <Download size={17} /> {type[0].toUpperCase() + type.slice(1)} CSV
            </button>
          ))}
        </div>
      </Panel>
      {!window.Fit && <Panel
        title="Install ANIMESH FIT"
        subtitle="Add the app to your home screen"
      >
        <div className="row">
          <Smartphone size={24} className="gold" />
          <div>
            <strong>
              {window.matchMedia("(display-mode: standalone)").matches
                ? "Running as installed app"
                : available
                  ? "Ready to install"
                  : "Browser installation"}
            </strong>
            <p className="muted small">
              {offline
                ? "Offline service worker is ready."
                : "Offline caching activates in the production build on HTTPS or localhost."}
            </p>
          </div>
        </div>
        {available ? (
          <button
            className="primary"
            onClick={async () => {
              const ev = installEvent;
              if (!ev) return;
              try {
                await ev.prompt();
                const choice = await ev.userChoice;
                notify(
                  choice.outcome === "accepted"
                    ? "Installation accepted"
                    : "Installation dismissed",
                );
              } catch {
                notify("Use the browser menu to install.");
              } finally {
                installEvent = null;
                setAvailable(false);
              }
            }}
          >
            Install application
          </button>
        ) : (
          <p>
            On Android Chrome, open the hosted HTTPS app and select{" "}
            <strong>Install app</strong> or <strong>Add to Home screen</strong>{" "}
            from the three-dot menu.
          </p>
        )}
      </Panel>}
      <Panel title="Reset local data">
        <p className="muted">
          Permanently remove the journal and restore the defaults. This cannot
          be undone without a backup.
        </p>
        <button
          className="secondary danger"
          onClick={() => {
            if (
              confirm(
                "Permanently delete all local journal entries, settings and photos?",
              )
            )
              void update(() => freshData(), "Local data reset");
          }}
        >
          <Trash2 size={16} /> Reset all data
        </button>
      </Panel>
    </>
  );
}
