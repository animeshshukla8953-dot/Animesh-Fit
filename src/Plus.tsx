import { useEffect, useState, useRef } from "react";
import { useStore } from "./database/Store";
import { Panel, Field } from "./components/ui";
import { report } from "./utils/stats";
import { day } from "./utils/dates";
declare global {
  interface Window {
    Fit?: {
      save: (n: string, b: string) => void;
      share: (s: string) => void;
      lock: (v: boolean) => void;
      locked: () => boolean;
      remind: (time: string) => void;
      shortcut: (name: string) => void;
    };
  }
}
export function Welcome() {
  const { data, update } = useStore();
  const [heightCm,setHeight]=useState(data.settings.heightCm);
  const [name, set] = useState(
    data.settings.name === "Animesh" ? "" : data.settings.name,
  );
  return (
    <main className="boot">
      <Panel title="Make it yours">
        <h1 className="gold">{name.trim().toUpperCase() || "YOUR"} FIT</h1>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim())
              void update((d) => ({
                ...d,
                settings: { ...d.settings, name: name.trim(), heightCm, ready: true },
              }));
          }}
        >
          <Field label="Your first name or nickname">
            <input
              required
              maxLength={32}
              value={name}
              onChange={(e) => set(e.target.value)}
            />
          </Field>
          <Field label="Height in cm (optional)"><input type="number" inputMode="decimal" min="0.1" max="300" step="0.1" value={heightCm??""} onChange={e=>setHeight(e.target.value?Number(e.target.value):undefined)}/></Field><button className="primary" disabled={!name.trim()}>
            Open my journal
          </button>
        </form>
        <small>Saved only on this device</small>
      </Panel>
    </main>
  );
}
export function Timer() {
  const [end, set] = useState(0),
    [now, tick] = useState(Date.now),
    [seconds, duration] = useState(60);
  useEffect(() => {
    if (!end) return;
    const t = setInterval(() => tick(Date.now()), 250);
    return () => clearInterval(t);
  }, [end]);
  return (
    <div className="toolbar">
      <strong>Rest timer</strong>
      {end ? (
        <>
          <output>
            {Math.ceil((end - now) / 1000) > 0
              ? Math.ceil((end - now) / 1000) + " s"
              : "Timer finished"}
          </output>
          <button type="button" className="secondary" onClick={() => set(0)}>
            Reset
          </button>
        </>
      ) : (
        <>
          <input
            style={{ width: 90 }}
            aria-label="Rest seconds"
            type="number"
            min="1"
            max="3600"
            value={seconds || ""}
            onChange={(e) => duration(+e.target.value)}
          />
          <button
            type="button"
            className="secondary"
            disabled={
              !Number.isInteger(seconds) || seconds < 1 || seconds > 3600
            }
            onClick={() => {
              tick(Date.now());
              set(Date.now() + seconds * 1000);
            }}
          >
            Start (s)
          </button>
        </>
      )}
    </div>
  );
}
export function Extras() {
  const { data, update, notify } = useStore(),
    [time, set] = useState(localStorage.reminder || ""),
    [lock, toggle] = useState(window.Fit?.locked() || false);
  return (
    <Panel title="Personal touches">
      <Field label="Accent">
        <select
          value={data.settings.accent || "Gold"}
          onChange={(e) => {
            const accent = e.target.value;
            void update((d) => ({ ...d, settings: { ...d.settings, accent } }));
          }}
        >
          {["Gold", "Midnight Blue", "Emerald"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </Field>
      {window.Fit && (
        <>
          <button
            className="secondary"
            onClick={() => window.Fit?.shortcut(data.settings.name)}
          >
            Add personalized shortcut
          </button>
          <label className="check-label">
            <input
              type="checkbox"
              checked={lock}
              onChange={(e) => {
                window.Fit?.lock(e.target.checked);
                toggle(!!window.Fit?.locked());
              }}
            />{" "}
            Require phone unlock on return
          </label>
          <Field label="Daily journal reminder">
            <input
              type="time"
              value={time}
              onChange={(e) => set(e.target.value)}
            />
          </Field>
          <div className="toolbar">
            <button
              className="secondary"
              disabled={!time}
              onClick={() => {
                localStorage.reminder = time;
                window.Fit?.remind(time);
                notify("Allow notifications for reminders");
              }}
            >
              Schedule
            </button>
            <button
              className="secondary"
              onClick={() => {
                localStorage.reminder = "";
                set("");
                window.Fit?.remind("");
              }}
            >
              Cancel reminder
            </button>
          </div>
        </>
      )}
    </Panel>
  );
}
export function Recap({ date }: { date: string }) {
  const { data, notify } = useStore(),
    rows = report(data, date, 7),
    [items, set] = useState([true, false, false]);
  const lines = [
    "Training sessions " + rows.reduce((a, x) => a + x.sessions, 0),
    "Rest days logged " + rows.filter((x) => x.rest).length,
    "Meal entries " + rows.reduce((a, x) => a + x.meals, 0),
  ];
  const msg = ["My week · " + date, ...lines.filter((_, i) => items[i])].join(
    "\n",
  );
  return (
    <Panel title="Share my week">
      {lines.map((l, i) => (
        <label className="check-label" key={i}>
          <input
            type="checkbox"
            checked={items[i]}
            onChange={() => set(items.map((v, j) => (i === j ? !v : v)))}
          />
          {l}
        </label>
      ))}
      <pre>{msg}</pre>
      <button
        className="primary"
        disabled={!items.some(Boolean)}
        onClick={async () => {
          try {
            if (window.Fit) window.Fit.share(msg);
            else if (navigator.share) await navigator.share({ text: msg });
            else {
              await navigator.clipboard.writeText(msg);
              notify("Copied");
            }
          } catch {
            notify("Sharing cancelled or unavailable");
          }
        }}
      >
        Share selected summary
      </button>
    </Panel>
  );
}
export function Voice() {
  const { data, update, notify } = useStore(),
    rec = useRef<MediaRecorder | null>(null),
    [busy, set] = useState(false);
  useEffect(
    () => () => {
      rec.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );
  async function record() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const r = new MediaRecorder(stream);
      rec.current = r;
      r.ondataavailable = (e) => {
        if (!e.data.size) return;
        const f = new FileReader();
        f.onload = () => {
          const note = {
            id: crypto.randomUUID(),
            date: day(),
            src: String(f.result),
          };
          void update(
            (d) => ({ ...d, voice: [...(d.voice || []), note] }),
            "Voice note saved",
          );
        };
        f.readAsDataURL(e.data);
      };
      r.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        set(false);
      };
      r.start();
      set(true);
      setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 30000);
    } catch {
      notify("Allow microphone access and try again");
    }
  }
  return (
    <Panel title="Voice diary">
      <button
        className="secondary"
        onClick={() => (busy ? rec.current?.stop() : void record())}
      >
        {busy ? "Stop and save" : "Record up to 30 seconds"}
      </button>
      {data.voice?.map((v) => (
        <div key={v.id}>
          <small>{v.date}</small>
          <div className="row">
            <audio
              style={{ minWidth: 0, width: "100%" }}
              controls
              src={v.src}
            />
            <button
              className="secondary"
              onClick={() => {
                if (confirm("Delete recording?"))
                  void update((d) => ({
                    ...d,
                    voice: d.voice?.filter((x) => x.id !== v.id),
                  }));
              }}
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </Panel>
  );
}
