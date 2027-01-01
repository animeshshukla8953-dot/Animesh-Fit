import { useState } from "react";
import { Moon, Droplets, HeartPulse, Sun } from "lucide-react";
import { useStore } from "../../database/Store";
import { Voice } from "../../Plus";
import {
  recoverySchema,
  type Recovery as RecoveryRecord,
} from "../../database/schema";
import { niceDate } from "../../utils/dates";
import { report, avg } from "../../utils/stats";
import {
  Heading,
  Panel,
  Field,
  DateControl,
  Stat,
  Empty,
  ConfirmDelete,
} from "../../components/ui";
import { Trend } from "../../components/Charts";
const blank = (date: string): RecoveryRecord => ({
  date,
  sleep: null,
  water: null,
  energy: "Not recorded",
  soreness: "Not recorded",
  rest: false,
  notes: "",
});
function CheckIn({ initial }: { initial: RecoveryRecord }) {
  const { update, notify } = useStore(),
    [r, setR] = useState(initial),
    [saving, setSaving] = useState(false);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const valid = recoverySchema.safeParse(r);
        if (!valid.success) {
          notify(valid.error.issues[0].message);
          return;
        }
        setSaving(true);
        await update(
          (d) => ({
            ...d,
            recovery: [
              ...d.recovery.filter((x) => x.date !== r.date),
              valid.data,
            ],
          }),
          "Recovery check-in saved",
        );
        setSaving(false);
      }}
    >
      <div className="form-grid">
        <Field label="Sleep (hours)">
          <input
            type="number"
            min="0"
            max="24"
            step="0.1"
            value={r.sleep ?? ""}
            placeholder="Not recorded"
            onChange={(e) =>
              setR({
                ...r,
                sleep: e.target.value === "" ? null : e.target.valueAsNumber,
              })
            }
          />
        </Field>
        <Field label="Water (litres)">
          <input
            type="number"
            min="0"
            max="20"
            step="0.05"
            value={r.water ?? ""}
            placeholder="Not recorded"
            onChange={(e) =>
              setR({
                ...r,
                water: e.target.value === "" ? null : e.target.valueAsNumber,
              })
            }
          />
        </Field>
        <Field label="Energy">
          <select
            value={r.energy}
            onChange={(e) =>
              setR({ ...r, energy: e.target.value as RecoveryRecord["energy"] })
            }
          >
            {["Not recorded", "Low", "Steady", "High"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </Field>
        <Field label="Muscle soreness">
          <select
            value={r.soreness}
            onChange={(e) =>
              setR({
                ...r,
                soreness: e.target.value as RecoveryRecord["soreness"],
              })
            }
          >
            {["Not recorded", "None", "Mild", "Moderate", "High"].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </Field>
      </div>
      <label className="check-label">
        <input
          type="checkbox"
          checked={r.rest}
          onChange={(e) => setR({ ...r, rest: e.target.checked })}
        />{" "}
        Rest day
      </label>
      <Field label="Recovery notes">
        <textarea
          maxLength={2000}
          value={r.notes}
          placeholder="How did you feel today?"
          onChange={(e) => setR({ ...r, notes: e.target.value })}
        />
      </Field>
      <button className="primary" disabled={saving}>
        {saving ? "Saving…" : "Save check-in"}
      </button>
    </form>
  );
}
export function Recovery({
  date,
  setDate,
}: {
  date: string;
  setDate: (d: string) => void;
}) {
  const { data, update } = useStore(),
    r = data.recovery.find((x) => x.date === date),
    week = report(data, date, 7),
    sleep = avg(week.map((p) => p.sleep)),
    water = avg(week.map((p) => p.water));
  return (
    <>
      <Heading
        title="Recovery"
        description="Rest is part of training. Record how your body feels."
        action={<DateControl date={date} onChange={setDate} />}
      />
      <div className="stat-grid three">
        <Stat
          label="Average recorded sleep"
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
          sub="Last 7 days"
          icon={<Moon size={20} />}
        />
        <Stat
          label="Average recorded water"
          value={
            water === null ? (
              "—"
            ) : (
              <>
                {water.toFixed(1)}
                <small> L</small>
              </>
            )
          }
          sub="Last 7 days"
          icon={<Droplets size={20} />}
        />
        <Stat
          label="Rest days recorded"
          value={week.filter((p) => p.rest).length}
          sub="Last 7 days"
          icon={<Sun size={20} />}
        />
      </div>
      <div className="two-col">
        <Panel title="Daily check-in" subtitle={niceDate(date)}>
          <CheckIn
            key={date + "-" + JSON.stringify(r ?? null)}
            initial={r ?? blank(date)}
          />
        </Panel>
        <Panel title="Sleep history" subtitle="Only logged values are shown">
          <Trend data={week} series={[{ key: "sleep", name: "Hours slept" }]} />
          <div className="callout">
            <HeartPulse size={19} />
            <p>
              Use your notes to notice what helps you feel rested. Missing days
              do not mean failure.
            </p>
          </div>
        </Panel>
      </div>
      <Voice />
      <Panel title="Check-in history">
        {data.recovery.length ? (
          data.recovery
            .slice()
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((x) => (
              <div className="mini-row" key={x.date}>
                <button
                  className="title-button"
                  onClick={() => setDate(x.date)}
                >
                  {niceDate(x.date)}
                  <span className="small muted block">
                    {x.sleep === null ? "No sleep log" : x.sleep + " h sleep"} ·{" "}
                    {x.water === null ? "No water log" : x.water + " L water"} ·{" "}
                    {x.energy}
                    {x.rest ? " · Rest" : ""}
                  </span>
                </button>
                <ConfirmDelete
                  label={"check-in for " + niceDate(x.date)}
                  onDelete={() =>
                    void update((d) => ({
                      ...d,
                      recovery: d.recovery.filter((v) => v.date !== x.date),
                    }))
                  }
                />
              </div>
            ))
        ) : (
          <Empty icon={<Moon />} title="No check-ins recorded" />
        )}
      </Panel>
    </>
  );
}
