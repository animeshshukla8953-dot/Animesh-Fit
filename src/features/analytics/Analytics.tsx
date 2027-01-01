import { useState } from "react";
import { Dumbbell, Moon, CalendarCheck, Utensils } from "lucide-react";
import { useStore } from "../../database/Store";
import { Recap } from "../../Plus";
import { report, avg, exerciseHistory, exerciseNames } from "../../utils/stats";
import { shift, niceDate } from "../../utils/dates";
import {
  Heading,
  Panel,
  Stat,
  DateControl,
  Empty,
  Field,
} from "../../components/ui";
import { Trend } from "../../components/Charts";
export function Analytics({
  date,
  setDate,
}: {
  date: string;
  setDate: (d: string) => void;
}) {
  const { data } = useStore(),
    [period, setPeriod] = useState(7),
    [exercise, setExercise] = useState(""),
    rows = report(data, date, period),
    start = shift(date, 1 - period),
    sleep = avg(rows.map((r) => r.sleep)),
    names = exerciseNames(data),
    selected = names.includes(exercise) ? exercise : names[0] || "",
    progress = exerciseHistory(data, selected).filter(
      (x) => x.date >= start && x.date <= date,
    );
  const habitRows = rows.map((r) => ({
      ...r,
      habits: data.habitLogs.some((l) => l.date === r.date) ? r.habits : null,
    })),
    habits = avg(habitRows.map((r) => r.habits));
  return (
    <>
      <Heading
        title="Progress & analytics"
        description={niceDate(start) + " – " + niceDate(date)}
        action={<DateControl date={date} onChange={setDate} />}
      />
      <div className="toolbar">
        <div className="segmented">
          <button
            className={period === 7 ? "active" : ""}
            onClick={() => setPeriod(7)}
          >
            Weekly
          </button>
          <button
            className={period === 30 ? "active" : ""}
            onClick={() => setPeriod(30)}
          >
            Monthly
          </button>
        </div>
      </div>
      <div className="stat-grid">
        <Stat
          label="Training sessions"
          value={rows.reduce((n, r) => n + r.sessions, 0)}
          sub="Recorded sessions"
          icon={<Dumbbell size={20} />}
        />
        <Stat
          label="Meals logged"
          value={rows.reduce((n, r) => n + r.meals, 0)}
          sub="Journal entries"
          icon={<Utensils size={20} />}
        />
        <Stat
          label="Average sleep"
          value={
            sleep === null ? (
              "—"
            ) : (
              <>
                {sleep.toFixed(1)}
                <small> h</small>
              </>
            )
          }
          sub="Recorded days only"
          icon={<Moon size={20} />}
        />
        <Stat
          label="Habit completion"
          value={habits === null ? "—" : Math.round(habits) + "%"}
          sub="Check-in days only"
          icon={<CalendarCheck size={20} />}
        />
      </div>
      <Recap date={date} />
      <div className="two-col">
        <Panel title="Workout consistency">
          <Trend
            data={rows}
            series={[{ key: "sessions", name: "Sessions" }]}
            kind="bar"
          />
        </Panel>
        <Panel title="Training sets">
          <Trend
            data={rows}
            series={[{ key: "sets", name: "Sets" }]}
            kind="bar"
          />
        </Panel>
        <Panel
          title="Recorded strength"
          subtitle="Highest external weight recorded per session"
        >
          {names.length ? (
            <>
              <Field label="Exercise">
                <select
                  value={selected}
                  onChange={(e) => setExercise(e.target.value)}
                >
                  {names.map((n) => (
                    <option key={n}>{n}</option>
                  ))}
                </select>
              </Field>
              <Trend
                data={progress.map((p) => ({ ...p, label: p.date.slice(5) }))}
                series={[{ key: "weight", name: "Weight (kg)" }]}
              />
            </>
          ) : (
            <Empty title="Log an exercise to see its history" />
          )}
        </Panel>
        <Panel title="Training volume" subtitle="External weight × reps">
          <Trend
            data={rows}
            series={[{ key: "volume", name: "kg × reps" }]}
            kind="bar"
          />
        </Panel>
        <Panel title="Sleep trends">
          <Trend
            data={rows}
            series={[{ key: "sleep", name: "Hours", color: "#929fe5" }]}
          />
        </Panel>
        <Panel title="Water log">
          <Trend
            data={rows}
            series={[{ key: "water", name: "Litres", color: "#76afd8" }]}
          />
        </Panel>
        <Panel title="Habit check-ins" subtitle="Unlogged days are not scored">
          <Trend
            data={habitRows}
            series={[
              { key: "habits", name: "Completion (%)", color: "#70bd9e" },
            ]}
          />
        </Panel>
        <Panel title="Meals recorded">
          <Trend
            data={rows}
            series={[{ key: "meals", name: "Meals logged" }]}
            kind="bar"
          />
        </Panel>
      </div>
    </>
  );
}
