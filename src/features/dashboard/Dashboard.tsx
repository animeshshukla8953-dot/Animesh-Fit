import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Leaf,
  Moon,
  Plus,
  ArrowUpRight,
} from "lucide-react";
import { useStore } from "../../database/Store";
import { daily, report, setsIn } from "../../utils/stats";
import { DateControl, Panel, Stat, Empty, Progress } from "../../components/ui";
import { Trend } from "../../components/Charts";
import { day, niceDate } from "../../utils/dates";
export type Page =
  | "dashboard"
  | "workouts"
  | "nutrition"
  | "recovery"
  | "habits"
  | "gallery"
  | "analytics"
  | "settings";
export function Dashboard({
  date,
  setDate,
  navigate,
}: {
  date: string;
  setDate: (d: string) => void;
  navigate: (p: Page) => void;
}) {
  const { data } = useStore(),
    d = daily(data, date),
    week = report(data, date, 7),
    rec = d.recovery;
  const today = date === day();
  return (
    <>
      <div className="welcome">
        <div>
          <div className="eyebrow">
            <CalendarDays size={14} /> {niceDate(date)}
          </div>
          <h1>
            {today ? "Welcome back" : "Your daily journal"},{" "}
            {data.settings.name}.
          </h1>
          <p>Train with intention. Make time for recovery.</p>
        </div>
        <DateControl date={date} onChange={setDate} />
      </div>
      <section className="hero">
        <div className="hero-grid" />
        <div className="hero-content">
          <h2>
            Log your next
            <br />
            <span>training session.</span>
          </h2>
          <p>Record exercises, sets, reps and how you felt.</p>
          <button className="primary" onClick={() => navigate("workouts")}>
            <Plus size={18} /> Log a workout
          </button>
        </div>
        <div className="hero-art" aria-hidden="true">
          <Dumbbell size={148} strokeWidth={1.1} />
          <div className="hero-ring" />
        </div>
        <div className="hero-footer">
          <span>
            <span className="status-dot" /> Private by default
          </span>
        </div>
      </section>
      <div className="stat-grid">
        <Stat
          label="Workouts"
          value={d.workouts.length}
          sub={
            rec?.rest
              ? "Rest day logged"
              : d.workouts.length
                ? "Sessions recorded"
                : "No session logged"
          }
          icon={<Dumbbell size={20} />}
        />
        <Stat
          label="Meals logged"
          value={d.meals.length}
          sub={data.settings.diet + " preference"}
          icon={<Leaf size={20} />}
        />
        <Stat
          label="Water"
          value={
            rec?.water == null ? (
              "—"
            ) : (
              <>
                {rec.water}
                <small> L</small>
              </>
            )
          }
          sub="Daily check-in"
          icon={<Droplets size={20} />}
        />
        <Stat
          label="Sleep"
          value={
            rec?.sleep == null ? (
              "—"
            ) : (
              <>
                {rec.sleep}
                <small> h</small>
              </>
            )
          }
          sub="Daily check-in"
          icon={<Moon size={20} />}
        />
        <Stat
          label="Habits logged"
          value={
            <>
              {d.done}
              <small> / {d.habits.length}</small>
            </>
          }
          sub="Your daily choices"
          icon={<CheckCircle2 size={20} />}
        />
        <Stat
          label="Training sets"
          value={d.workouts.reduce((n, w) => n + setsIn(w), 0)}
          sub="Sets recorded today"
          icon={<Activity size={20} />}
        />
      </div>
      <div className="two-col">
        <Panel
          title="Training this week"
          subtitle="Recorded sessions over the last 7 days"
          action={
            <button
              className="text-button"
              onClick={() => navigate("analytics")}
            >
              Reports <ArrowUpRight size={15} />
            </button>
          }
        >
          <div className="chart-summary">
            <strong>{week.reduce((n, p) => n + p.sessions, 0)}</strong>
            <span>sessions</span>
          </div>
          <Trend
            data={week}
            series={[{ key: "sessions", name: "Sessions" }]}
            kind="bar"
            height={204}
          />
        </Panel>
        <Panel
          title="Daily habits"
          subtitle="Check in without needing a perfect day"
          action={
            <button className="text-button" onClick={() => navigate("habits")}>
              View <ArrowUpRight size={15} />
            </button>
          }
        >
          <div className="habit-progress">
            <strong>{d.percent == null ? "—" : d.percent + "%"}</strong>
            <Progress value={d.percent ?? 0} />
          </div>
          {d.habits.length ? (
            d.habits.slice(0, 5).map((h) => (
              <div className="mini-row" key={h.id}>
                <span>{h.name}</span>
                <span
                  className={
                    data.habitLogs.some(
                      (l) => l.date === date && l.habitId === h.id && l.done,
                    )
                      ? "gold"
                      : "muted"
                  }
                >
                  {data.habitLogs.some(
                    (l) => l.date === date && l.habitId === h.id && l.done,
                  )
                    ? "Logged"
                    : "Not logged"}
                </span>
              </div>
            ))
          ) : (
            <Empty title="No habits yet" />
          )}
        </Panel>
      </div>
      <div className="two-col">
        <Panel
          title="Today's training"
          action={
            <button
              className="text-button"
              onClick={() => navigate("workouts")}
            >
              Open tracker <ArrowUpRight size={15} />
            </button>
          }
        >
          {d.workouts.length ? (
            d.workouts.map((w) => (
              <div key={w.id} className="mini-row">
                <div>
                  <strong>{w.name}</strong>
                  <div className="small muted">
                    {w.kind} · {w.exercises.length} exercises
                  </div>
                </div>
                <span className="chip">{setsIn(w)} sets</span>
              </div>
            ))
          ) : (
            <Empty
              icon={<Dumbbell />}
              title="No workout logged"
              description="Training and rest days both belong in your journal."
            />
          )}
        </Panel>
        <Panel
          title="Recovery"
          action={
            <button
              className="text-button"
              onClick={() => navigate("recovery")}
            >
              Check in <ArrowUpRight size={15} />
            </button>
          }
        >
          {rec ? (
            <>
              <div className="mini-row">
                <span>Energy</span>
                <strong>{rec.energy}</strong>
              </div>
              <div className="mini-row">
                <span>Soreness</span>
                <strong>{rec.soreness}</strong>
              </div>
              <div className="mini-row">
                <span>Rest day</span>
                <strong>{rec.rest ? "Yes" : "No"}</strong>
              </div>
              {rec.notes && <p className="muted">{rec.notes}</p>}
            </>
          ) : (
            <Empty
              icon={<Moon />}
              title="How are you feeling?"
              description="Log sleep, water, energy and rest."
            />
          )}
        </Panel>
      </div>
    </>
  );
}
