import { useState } from "react";
import {
  CalendarDays,
  Check,
  Plus,
  Pencil,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { useStore } from "../../database/Store";
import { day, id, monthDays, monthLabel, niceDate } from "../../utils/dates";
import { daily, streak } from "../../utils/stats";
import {
  Heading,
  Panel,
  Empty,
  Field,
  Modal,
  DateControl,
  Progress,
  ConfirmDelete,
} from "../../components/ui";
import type { Habit } from "../../database/schema";
export function Habits({
  date,
  setDate,
}: {
  date: string;
  setDate: (d: string) => void;
}) {
  const { data, update, notify } = useStore(),
    [edit, setEdit] = useState<Habit | null>(null),
    [saving, setSaving] = useState(false);
  const d = daily(data, date),
    month = date.slice(0, 7),
    days = monthDays(month),
    offset =
      (new Date(month + "-01T12:00:00").getDay() +
        (data.settings.weekStart === "monday" ? 6 : 0)) %
      7;
  const monthChange = (n: number) => {
    let m = new Date(month + "-01T12:00:00");
    m.setMonth(m.getMonth() + n);
    setDate(day(m));
  };
  const toggle = (h: Habit) =>
    void update((prev) => {
      const done = prev.habitLogs.some(
        (l) => l.date === date && l.habitId === h.id && l.done,
      );
      return {
        ...prev,
        habitLogs: [
          ...prev.habitLogs.filter(
            (l) => !(l.date === date && l.habitId === h.id),
          ),
          { date, habitId: h.id, done: !done },
        ],
      };
    }, "Habit updated");
  return (
    <>
      <Heading
        title="Daily habits"
        description="Make space for the routines that support you."
        action={
          <button
            className="primary"
            onClick={() => setEdit({ id: id(), name: "", created: date })}
          >
            <Plus size={18} /> New habit
          </button>
        }
      />
      <div className="two-col">
        <Panel
          title="Daily check-in"
          subtitle={niceDate(date)}
          action={<DateControl date={date} onChange={setDate} />}
        >
          <div className="habit-progress">
            <strong>
              {d.done}/{d.habits.length}
            </strong>
            <Progress value={d.percent ?? 0} />
          </div>
          {data.habits.length ? (
            data.habits.map((h) => {
              const done = data.habitLogs.some(
                (l) => l.date === date && l.habitId === h.id && l.done,
              );
              return (
                <div className="habit-row" key={h.id}>
                  <button
                    aria-pressed={done}
                    className={"habit-toggle " + (done ? "checked" : "")}
                    disabled={h.created > date}
                    onClick={() => toggle(h)}
                  >
                    <span className="checkbox-box">
                      {done && <Check size={16} />}
                    </span>
                    <span>
                      <strong>{h.name}</strong>
                      <span className="small muted block">
                        {h.created > date
                          ? "Not started yet"
                          : streak(data, h.id, date) +
                            " consecutive logged days"}
                      </span>
                    </span>
                  </button>
                  <button
                    className="icon-button"
                    aria-label={"Edit " + h.name}
                    onClick={() => setEdit(h)}
                  >
                    <Pencil size={16} />
                  </button>
                  <ConfirmDelete
                    label={h.name + " and its history"}
                    onDelete={() =>
                      void update((p) => ({
                        ...p,
                        habits: p.habits.filter((x) => x.id !== h.id),
                        habitLogs: p.habitLogs.filter(
                          (l) => l.habitId !== h.id,
                        ),
                      }))
                    }
                  />
                </div>
              );
            })
          ) : (
            <Empty icon={<CalendarDays />} title="No habits yet" />
          )}
        </Panel>
        <Panel
          title="Monthly calendar"
          action={
            <div className="row">
              <button
                className="icon-button"
                aria-label="Previous month"
                onClick={() => monthChange(-1)}
              >
                <ChevronLeft size={18} />
              </button>
              <strong>{monthLabel(month)}</strong>
              <button
                className="icon-button"
                aria-label="Next month"
                onClick={() => monthChange(1)}
              >
                <ChevronRight size={18} />
              </button>
            </div>
          }
        >
          <div className="calendar">
            {(data.settings.weekStart === "monday"
              ? ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"]
              : ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"]
            ).map((v) => (
              <span className="calendar-label" key={v}>
                {v}
              </span>
            ))}
            {Array.from({ length: offset }, (_, i) => (
              <span key={"blank" + i} />
            ))}
            {days.map((v) => {
              const p = daily(data, v),
                logged = p.done > 0;
              return (
                <button
                  key={v}
                  className={
                    "calendar-day " +
                    (logged ? "has-log" : "") +
                    (v === date ? " selected" : "")
                  }
                  onClick={() => setDate(v)}
                  aria-label={
                    niceDate(v) +
                    (logged ? ", " + p.done + " habits recorded" : "")
                  }
                >
                  <span>{Number(v.slice(8))}</span>
                  <small>
                    {p.workouts.length ? "T" : ""}
                    {p.recovery?.rest ? "R" : ""}
                  </small>
                  {logged && <span className="calendar-dot" />}
                </button>
              );
            })}
          </div>
          <div className="calendar-legend">
            <span className="calendar-dot" /> Habits recorded{" "}
            <span className="legend-selected" /> Selected day
          </div>
          <p className="small muted">
            T = Training · R = Rest. Blank days are simply unlogged, not missed
            goals.
          </p>
        </Panel>
      </div>
      {edit && (
        <Modal
          title={
            data.habits.some((x) => x.id === edit.id)
              ? "Edit habit"
              : "New habit"
          }
          onClose={() => setEdit(null)}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!edit.name.trim()) {
                notify("Enter a habit name.");
                return;
              }
              setSaving(true);
              if (
                await update(
                  (p) => ({
                    ...p,
                    habits: p.habits.some((x) => x.id === edit.id)
                      ? p.habits.map((x) => (x.id === edit.id ? edit : x))
                      : [...p.habits, edit],
                  }),
                  "Habit saved",
                )
              )
                setEdit(null);
              setSaving(false);
            }}
          >
            <Field label="Habit name">
              <input
                required
                maxLength={120}
                value={edit.name}
                onChange={(e) => setEdit({ ...edit, name: e.target.value })}
              />
            </Field>
            <button className="primary full" disabled={saving}>
              Save habit
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
