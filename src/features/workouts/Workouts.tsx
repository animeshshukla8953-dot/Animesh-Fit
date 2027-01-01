import { useState } from "react";
import {
  Dumbbell,
  Plus,
  Trash2,
  Pencil,
  Copy,
  Timer as ClockIcon,
  History,
} from "lucide-react";
import { useStore } from "../../database/Store";
import { Timer } from "../../Plus";
import {
  kinds,
  workoutSchema,
  routineSchema,
  type Workout,
  type Routine,
  type Kind,
} from "../../database/schema";
import { day, id, niceDate } from "../../utils/dates";
import {
  exerciseHistory,
  exerciseNames,
  setsIn,
  volume,
  report,
} from "../../utils/stats";
import {
  Heading,
  Panel,
  Field,
  Modal,
  Empty,
  ConfirmDelete,
  Stat,
} from "../../components/ui";
import { Trend } from "../../components/Charts";
const makeSet = () => ({ id: id(), reps: NaN, weight: 0, rest: 0 });
const makeExercise = () => ({ id: id(), name: "", sets: [makeSet()] });
function newWorkout(date: string, routine?: Routine): Workout {
  return {
    id: id(),
    date,
    name: routine?.name || "",
    kind: routine?.kind || "Other",
    notes: "",
    exercises: routine
      ? routine.exercises.map((e) => ({
          id: id(),
          name: e.name,
          sets: Array.from({ length: e.sets }, makeSet),
        }))
      : [makeExercise()],
  };
}
function WorkoutEditor({
  value,
  onClose,
}: {
  value: Workout;
  onClose: () => void;
}) {
  const { data, update, notify } = useStore(),
    [w, setW] = useState(value),
    [saving, setSaving] = useState(false);
  function patchExercise(
    i: number,
    fn: (e: Workout["exercises"][number]) => Workout["exercises"][number],
  ) {
    setW((v) => ({
      ...v,
      exercises: v.exercises.map((e, j) => (j === i ? fn(e) : e)),
    }));
  }
  return (
    <Modal
      title={
        data.workouts.some((x) => x.id === w.id)
          ? "Edit workout"
          : "Log workout"
      }
      onClose={onClose}
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const result = workoutSchema.safeParse(w);
          if (!result.success) {
            notify(result.error.issues[0].message);
            return;
          }
          setSaving(true);
          if (
            await update(
              (d) => ({
                ...d,
                workouts: [
                  ...d.workouts.filter((x) => x.id !== w.id),
                  result.data,
                ],
              }),
              "Workout saved",
            )
          )
            onClose();
          setSaving(false);
        }}
      >
        <Timer />
        <div className="form-grid">
          <Field label="Workout name">
            <input
              required
              maxLength={120}
              placeholder="e.g. Upper body"
              value={w.name}
              onChange={(e) => setW({ ...w, name: e.target.value })}
            />
          </Field>
          <Field label="Date">
            <input
              required
              type="date"
              value={w.date}
              onChange={(e) => setW({ ...w, date: e.target.value })}
            />
          </Field>
          <Field label="Training type">
            <select
              value={w.kind}
              onChange={(e) => setW({ ...w, kind: e.target.value as Kind })}
            >
              {kinds.map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
          </Field>
        </div>
        {w.exercises.map((ex, i) => {
          const previous = exerciseHistory(
            {
              ...data,
              workouts: data.workouts.filter(
                (x) => x.id !== w.id && x.date <= w.date,
              ),
            },
            ex.name,
          ).at(-1);
          return (
            <div className="editor-block" key={ex.id}>
              <div className="row">
                <Field label={"Exercise " + (i + 1)}>
                  <input
                    required
                    maxLength={120}
                    placeholder="Exercise name"
                    value={ex.name}
                    onChange={(e) =>
                      patchExercise(i, (x) => ({ ...x, name: e.target.value }))
                    }
                  />
                </Field>
                <button
                  type="button"
                  className="icon-button danger"
                  aria-label="Remove exercise"
                  disabled={w.exercises.length === 1}
                  onClick={() =>
                    setW({
                      ...w,
                      exercises: w.exercises.filter((_, j) => i !== j),
                    })
                  }
                >
                  <Trash2 size={17} />
                </button>
              </div>
              {previous && (
                <p className="hint">
                  <History size={14} /> Previous: {previous.weight} kg highest
                  load · {previous.reps} max reps · {niceDate(previous.date)}
                </p>
              )}
              <div className="set-table">
                <div className="set-head">
                  <span>Set</span>
                  <span>Reps</span>
                  <span>kg</span>
                  <span>Rest (s)</span>
                  <span />
                </div>
                {ex.sets.map((s, j) => (
                  <div className="set-row" key={s.id}>
                    <span className="set-number">{j + 1}</span>
                    {(["reps", "weight", "rest"] as const).map((key) => (
                      <input
                        key={key}
                        aria-label={key + " set " + (j + 1)}
                        type="number"
                        required
                        min={key === "reps" ? 1 : 0}
                        max={
                          key === "reps" ? 200 : key === "weight" ? 1000 : 3600
                        }
                        step={key === "weight" ? "0.01" : "1"}
                        value={Number.isNaN(s[key]) ? "" : s[key]}
                        onChange={(e) =>
                          patchExercise(i, (x) => ({
                            ...x,
                            sets: x.sets.map((set) =>
                              set.id === s.id
                                ? { ...set, [key]: e.target.valueAsNumber }
                                : set,
                            ),
                          }))
                        }
                      />
                    ))}
                    <button
                      type="button"
                      className="icon-button danger"
                      disabled={ex.sets.length === 1}
                      aria-label={"Remove set " + (j + 1)}
                      onClick={() =>
                        patchExercise(i, (x) => ({
                          ...x,
                          sets: x.sets.filter((v) => v.id !== s.id),
                        }))
                      }
                    >
                      ×
                    </button>
                  </div>
                ))}
              </div>
              <button
                type="button"
                className="secondary small-button"
                onClick={() =>
                  patchExercise(i, (x) => ({
                    ...x,
                    sets: [
                      ...x.sets,
                      { ...(x.sets.at(-1) ?? makeSet()), id: id() },
                    ],
                  }))
                }
                disabled={ex.sets.length >= 30}
              >
                <Plus size={16} /> Add set
              </button>
            </div>
          );
        })}
        <button
          type="button"
          className="secondary full"
          onClick={() =>
            setW({ ...w, exercises: [...w.exercises, makeExercise()] })
          }
          disabled={w.exercises.length >= 40}
        >
          <Plus size={17} /> Add exercise
        </button>
        <Field label="Notes">
          <textarea
            maxLength={2000}
            placeholder="How did the workout feel?"
            value={w.notes}
            onChange={(e) => setW({ ...w, notes: e.target.value })}
          />
        </Field>
        <div className="form-actions">
          <button type="button" className="secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="primary" disabled={saving}>
            {saving ? "Saving…" : "Save workout"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
function RoutineEditor({
  value,
  onClose,
}: {
  value: Routine;
  onClose: () => void;
}) {
  const { update, notify } = useStore(),
    [r, setR] = useState(value),
    [saving, setSaving] = useState(false);
  return (
    <Modal title="Workout routine" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const v = routineSchema.safeParse(r);
          if (!v.success) {
            notify(v.error.issues[0].message);
            return;
          }
          setSaving(true);
          if (
            await update(
              (d) => ({
                ...d,
                routines: [...d.routines.filter((x) => x.id !== r.id), v.data],
              }),
              "Routine saved",
            )
          )
            onClose();
          setSaving(false);
        }}
      >
        <Field label="Routine name">
          <input
            required
            maxLength={120}
            value={r.name}
            onChange={(e) => setR({ ...r, name: e.target.value })}
          />
        </Field>
        <Field label="Type">
          <select
            value={r.kind}
            onChange={(e) => setR({ ...r, kind: e.target.value as Kind })}
          >
            {kinds.map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </Field>
        {r.exercises.map((x, i) => (
          <div className="routine-row" key={i}>
            <Field label="Exercise">
              <input
                required
                maxLength={120}
                value={x.name}
                onChange={(e) =>
                  setR({
                    ...r,
                    exercises: r.exercises.map((v, j) =>
                      i === j ? { ...v, name: e.target.value } : v,
                    ),
                  })
                }
              />
            </Field>
            <Field label="Sets">
              <input
                required
                type="number"
                min="1"
                max="30"
                value={x.sets}
                onChange={(e) =>
                  setR({
                    ...r,
                    exercises: r.exercises.map((v, j) =>
                      i === j ? { ...v, sets: e.target.valueAsNumber } : v,
                    ),
                  })
                }
              />
            </Field>
            <button
              type="button"
              className="icon-button danger"
              disabled={r.exercises.length === 1}
              aria-label="Remove routine exercise"
              onClick={() =>
                setR({ ...r, exercises: r.exercises.filter((_, j) => i !== j) })
              }
            >
              <Trash2 size={17} />
            </button>
          </div>
        ))}
        <button
          type="button"
          className="secondary full"
          disabled={r.exercises.length >= 40}
          onClick={() =>
            setR({ ...r, exercises: [...r.exercises, { name: "", sets: 1 }] })
          }
        >
          <Plus size={16} /> Add exercise
        </button>
        <div className="form-actions">
          <button className="primary" disabled={saving}>
            Save routine
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function Workouts({ date }: { date: string }) {
  const { data, update } = useStore(),
    [editing, setEditing] = useState<Workout | null>(null),
    [routine, setRoutine] = useState<Routine | null>(null),
    [filter, setFilter] = useState("All"),
    [selected, setSelected] = useState(""),
    [expanded, setExpanded] = useState<string | null>(null);
  const names = exerciseNames(data),
    name = names.includes(selected) ? selected : names[0] || "",
    history = exerciseHistory(data, name),
    week = report(data, day(), 7);
  const list = data.workouts
    .filter((w) => filter === "All" || w.kind === filter)
    .sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <Heading
        title="Workouts"
        description="Plan sessions, record sets, and review your training history."
        action={
          <button
            className="primary"
            onClick={() => setEditing(newWorkout(date))}
          >
            <Plus size={18} /> Log workout
          </button>
        }
      />
      <div className="stat-grid three">
        <Stat
          label="Sessions this week"
          value={week.reduce((n, p) => n + p.sessions, 0)}
          icon={<Dumbbell size={20} />}
        />
        <Stat
          label="Sets this week"
          value={week.reduce((n, p) => n + p.sets, 0)}
        />
        <Stat
          label="Recorded load volume"
          value={Math.round(
            week.reduce((n, p) => n + p.volume, 0),
          ).toLocaleString()}
          sub="kg × reps · external weight"
        />
      </div>
      <Panel
        title="Your routines"
        subtitle="Reusable exercise lists"
        action={
          <button
            className="secondary"
            onClick={() =>
              setRoutine({
                id: id(),
                name: "",
                kind: "Other",
                exercises: [{ name: "", sets: 1 }],
              })
            }
          >
            <Plus size={16} /> New routine
          </button>
        }
      >
        {data.routines.length ? (
          <div className="tile-grid">
            {data.routines.map((r) => (
              <div className="tile" key={r.id}>
                <div className="row justify">
                  <span className="chip">{r.kind}</span>
                  <div className="row">
                    <button
                      className="icon-button"
                      aria-label={"Edit " + r.name}
                      onClick={() => setRoutine(r)}
                    >
                      <Pencil size={16} />
                    </button>
                    <ConfirmDelete
                      label={r.name}
                      onDelete={() =>
                        void update((d) => ({
                          ...d,
                          routines: d.routines.filter((x) => x.id !== r.id),
                        }))
                      }
                    />
                  </div>
                </div>
                <h3>{r.name}</h3>
                <p className="muted">
                  {r.exercises.map((e) => e.name).join(" · ")}
                </p>
                <button
                  className="secondary full"
                  onClick={() => setEditing(newWorkout(date, r))}
                >
                  Use routine
                </button>
              </div>
            ))}
          </div>
        ) : (
          <Empty
            icon={<Copy />}
            title="Create your first routine"
            description="Save your own Push, Pull, Legs or any other exercise list."
          />
        )}
      </Panel>
      <div className="two-col">
        <Panel title="Weekly training volume" subtitle="Recorded sets by day">
          <Trend
            data={week}
            series={[{ key: "sets", name: "Sets" }]}
            kind="bar"
          />
        </Panel>
        <Panel
          title="Exercise history"
          subtitle="Highest recorded external load per session"
        >
          {names.length ? (
            <>
              <Field label="Exercise">
                <select
                  value={name}
                  onChange={(e) => setSelected(e.target.value)}
                >
                  {names.map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </Field>
              <div className="row justify">
                <span className="muted">Recorded highest</span>
                <strong className="gold">
                  {Math.max(...history.map((h) => h.weight))} kg
                </strong>
              </div>
              <Trend
                data={history.map((h) => ({ ...h, label: h.date.slice(5) }))}
                series={[{ key: "weight", name: "Highest load (kg)" }]}
                height={180}
              />
              <p className="small muted">
                Records are descriptive, not targets to beat.
              </p>
            </>
          ) : (
            <Empty icon={<History />} title="No exercise history yet" />
          )}
        </Panel>
      </div>
      <Panel
        title="Workout history"
        action={
          <select
            aria-label="Filter workout type"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            {["All", ...kinds].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        }
      >
        {list.length ? (
          list.map((w) => (
            <article className="history-item" key={w.id}>
              <div className="row justify">
                <div>
                  <button
                    className="title-button"
                    onClick={() => setExpanded(expanded === w.id ? null : w.id)}
                  >
                    {w.name}
                  </button>
                  <div className="muted small">
                    {niceDate(w.date)} · {w.kind} · {setsIn(w)} sets
                  </div>
                </div>
                <div className="row">
                  <button
                    className="icon-button"
                    aria-label={"Edit " + w.name}
                    onClick={() => setEditing(w)}
                  >
                    <Pencil size={17} />
                  </button>
                  <ConfirmDelete
                    label={w.name}
                    onDelete={() =>
                      void update((d) => ({
                        ...d,
                        workouts: d.workouts.filter((x) => x.id !== w.id),
                      }))
                    }
                  />
                </div>
              </div>
              {expanded === w.id && (
                <div className="history-details">
                  {w.exercises.map((e) => (
                    <div key={e.id}>
                      <strong>{e.name}</strong>
                      {e.sets.map((s, i) => (
                        <div className="mini-row" key={s.id}>
                          <span>
                            Set {i + 1} · {s.reps} reps × {s.weight} kg
                          </span>
                          <span className="muted">
                            <ClockIcon size={14} /> {s.rest}s
                          </span>
                        </div>
                      ))}
                    </div>
                  ))}
                  <p className="small muted">
                    Volume: {volume(w).toFixed(1)} kg × reps
                  </p>
                  {w.notes && <p>{w.notes}</p>}
                </div>
              )}
            </article>
          ))
        ) : (
          <Empty
            icon={<Dumbbell />}
            title="No recorded workouts"
            description="Log a session when you're ready."
          />
        )}
      </Panel>
      {editing && (
        <WorkoutEditor value={editing} onClose={() => setEditing(null)} />
      )}
      {routine && (
        <RoutineEditor value={routine} onClose={() => setRoutine(null)} />
      )}
    </>
  );
}
