import { useState } from "react";
import { Utensils, Plus, Bookmark, Pencil, Trash2, Leaf } from "lucide-react";
import { useStore } from "../../database/Store";
import {
  mealTypes,
  mealSchema,
  savedMealSchema,
  type Meal,
  type MealType,
} from "../../database/schema";
import { id, niceDate } from "../../utils/dates";
import {
  Heading,
  Panel,
  Field,
  Modal,
  Empty,
  ConfirmDelete,
  DateControl,
} from "../../components/ui";
const foods = [
  "Roti",
  "Rice",
  "Dal",
  "Paneer",
  "Soya chunks",
  "Milk",
  "Curd",
  "Oats",
  "Banana",
  "Roasted chana",
  "Rajma",
  "Chole",
  "Sabzi",
  "Poha",
  "Upma",
  "Idli",
  "Dosa",
  "Sprouts",
  "Fruit",
  "Nuts",
];
function freshMeal(date: string, type: MealType = "Breakfast"): Meal {
  return {
    id: id(),
    date,
    type,
    foods: [{ id: id(), name: "", detail: "" }],
    notes: "",
  };
}
function MealEditor({ value, onClose }: { value: Meal; onClose: () => void }) {
  const { update, notify } = useStore(),
    [m, setM] = useState(value),
    [saving, setSaving] = useState(false);
  return (
    <Modal title="Meal journal" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          const valid = mealSchema.safeParse(m);
          if (!valid.success) {
            notify(valid.error.issues[0].message);
            return;
          }
          setSaving(true);
          if (
            await update(
              (d) => ({
                ...d,
                meals: [...d.meals.filter((x) => x.id !== m.id), valid.data],
              }),
              "Meal saved",
            )
          )
            onClose();
          setSaving(false);
        }}
      >
        <div className="form-grid">
          <Field label="Meal">
            <select
              value={m.type}
              onChange={(e) => setM({ ...m, type: e.target.value as MealType })}
            >
              {mealTypes.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Field>
          <Field label="Date">
            <input
              required
              type="date"
              value={m.date}
              onChange={(e) => setM({ ...m, date: e.target.value })}
            />
          </Field>
        </div>
        <label className="field">
          <span>Common vegetarian foods</span>
          <select
            value=""
            onChange={(e) => {
              const food = e.target.value;
              if (!food) return;
              setM((v) => ({
                ...v,
                foods:
                  v.foods.length === 1 && !v.foods[0].name
                    ? [{ ...v.foods[0], name: food }]
                    : v.foods.length >= 40
                      ? v.foods
                      : [...v.foods, { id: id(), name: food, detail: "" }],
              }));
            }}
          >
            <option value="">Choose to add…</option>
            {foods.map((f) => (
              <option key={f}>{f}</option>
            ))}
          </select>
        </label>
        {m.foods.map((f, i) => (
          <div className="editor-block compact" key={f.id}>
            <div className="row">
              <Field label={"Food " + (i + 1)}>
                <input
                  required
                  maxLength={120}
                  value={f.name}
                  placeholder="Food name"
                  onChange={(e) =>
                    setM({
                      ...m,
                      foods: m.foods.map((x) =>
                        x.id === f.id ? { ...x, name: e.target.value } : x,
                      ),
                    })
                  }
                />
              </Field>
              <button
                type="button"
                className="icon-button danger"
                aria-label="Remove food"
                disabled={m.foods.length === 1}
                onClick={() =>
                  setM({ ...m, foods: m.foods.filter((x) => x.id !== f.id) })
                }
              >
                <Trash2 size={17} />
              </button>
            </div>
            <Field label="Details (optional)">
              <input
                maxLength={160}
                value={f.detail}
                placeholder="e.g. homemade, with vegetables"
                onChange={(e) =>
                  setM({
                    ...m,
                    foods: m.foods.map((x) =>
                      x.id === f.id ? { ...x, detail: e.target.value } : x,
                    ),
                  })
                }
              />
            </Field>
          </div>
        ))}
        <button
          type="button"
          className="secondary full"
          disabled={m.foods.length >= 40}
          onClick={() =>
            setM({
              ...m,
              foods: [...m.foods, { id: id(), name: "", detail: "" }],
            })
          }
        >
          <Plus size={16} /> Add custom food
        </button>
        <Field label="Meal notes">
          <textarea
            maxLength={2000}
            placeholder="Taste, variety, or how you felt"
            value={m.notes}
            onChange={(e) => setM({ ...m, notes: e.target.value })}
          />
        </Field>
        <div className="form-actions">
          <button className="primary" disabled={saving}>
            Save meal
          </button>
        </div>
      </form>
    </Modal>
  );
}
export function Nutrition({
  date,
  setDate,
}: {
  date: string;
  setDate: (d: string) => void;
}) {
  const { data, update, notify } = useStore(),
    [editing, setEditing] = useState<Meal | null>(null),
    [saveAs, setSaveAs] = useState<Meal | null>(null),
    [savedName, setSavedName] = useState(""),
    [saving, setSaving] = useState(false);
  const today = data.meals.filter((m) => m.date === date);
  return (
    <>
      <Heading
        title="Meal journal"
        description={"Log a variety of meals and foods · " + data.settings.diet}
        action={
          <button
            className="primary"
            onClick={() => setEditing(freshMeal(date))}
          >
            <Plus size={18} /> Add meal
          </button>
        }
      />
      <div className="toolbar">
        <DateControl date={date} onChange={setDate} />
        <span className="chip">
          <Leaf size={14} /> {today.length} meals recorded
        </span>
      </div>
      {data.meals.length>0&&<Panel title="Repeat a recent meal" subtitle="Review before saving to the selected day">{data.meals.slice().reverse().sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3).map(m=><div className="mini-row" key={m.id}><div><strong>{m.type}</strong><p>{m.foods.map(f=>f.name).join(', ')}</p></div><button className="secondary" onClick={()=>setEditing({...m,id:id(),date,notes:'',foods:m.foods.map(f=>({...f,id:id()}))})}>Repeat</button></div>)}</Panel>}<div className="meal-grid">
        {mealTypes.map((t) => (
          <Panel
            key={t}
            title={t}
            action={
              <button
                className="icon-button"
                aria-label={"Add " + t}
                onClick={() => setEditing(freshMeal(date, t))}
              >
                <Plus size={19} />
              </button>
            }
          >
            {today.filter((m) => m.type === t).length ? (
              today
                .filter((m) => m.type === t)
                .map((m) => (
                  <article className="meal-item" key={m.id}>
                    <div className="row justify">
                      <span className="small muted">
                        {m.foods.length} foods
                      </span>
                      <div className="row">
                        <button
                          className="icon-button"
                          aria-label="Save meal template"
                          title="Save as reusable meal"
                          onClick={() => {
                            setSaveAs(m);
                            setSavedName(m.type);
                          }}
                        >
                          <Bookmark size={16} />
                        </button>
                        <button
                          className="icon-button"
                          aria-label="Edit meal"
                          onClick={() => setEditing(m)}
                        >
                          <Pencil size={16} />
                        </button>
                        <ConfirmDelete
                          label="meal"
                          onDelete={() =>
                            void update((d) => ({
                              ...d,
                              meals: d.meals.filter((x) => x.id !== m.id),
                            }))
                          }
                        />
                      </div>
                    </div>
                    {m.foods.map((f) => (
                      <div className="food-row" key={f.id}>
                        <Utensils size={15} />
                        <div>
                          <strong>{f.name}</strong>
                          {f.detail && (
                            <p className="small muted">{f.detail}</p>
                          )}
                        </div>
                      </div>
                    ))}
                    {m.notes && <p className="muted small">{m.notes}</p>}
                  </article>
                ))
            ) : (
              <p className="muted small">Nothing logged.</p>
            )}
          </Panel>
        ))}
      </div>
      <Panel title="Saved meals" subtitle="Reuse your regular meals">
        {data.savedMeals.length ? (
          <div className="tile-grid">
            {data.savedMeals.map((m) => (
              <div className="tile" key={m.id}>
                <div className="row justify">
                  <span className="chip">{m.type}</span>
                  <ConfirmDelete
                    label={m.name}
                    onDelete={() =>
                      void update((d) => ({
                        ...d,
                        savedMeals: d.savedMeals.filter((x) => x.id !== m.id),
                      }))
                    }
                  />
                </div>
                <h3>{m.name}</h3>
                <p className="muted">
                  {m.foods.map((f) => f.name).join(" · ")}
                </p>
                <button
                  className="secondary full"
                  onClick={() =>
                    setEditing({
                      id: id(),
                      date,
                      type: m.type,
                      foods: m.foods.map((f) => ({ ...f, id: id() })),
                      notes: m.notes,
                    })
                  }
                >
                  Use meal
                </button>
              </div>
            ))}
          </div>
        ) : (
          <Empty
            icon={<Bookmark />}
            title="No saved meals"
            description="Use the bookmark icon on a logged meal to make a reusable template."
          />
        )}
      </Panel>
      <Panel title="Meal history">
        {data.meals.length ? (
          data.meals
            .slice()
            .sort((a, b) => b.date.localeCompare(a.date))
            .map((m) => (
              <div className="mini-row" key={m.id}>
                <div>
                  <strong>{m.type}</strong>
                  <p className="small muted">
                    {niceDate(m.date)} · {m.foods.map((f) => f.name).join(", ")}
                  </p>
                </div>
                <button
                  className="icon-button"
                  aria-label="Open meal"
                  onClick={() => setEditing(m)}
                >
                  <Pencil size={16} />
                </button>
              </div>
            ))
        ) : (
          <Empty title="No meal records" />
        )}
      </Panel>
      {editing && (
        <MealEditor value={editing} onClose={() => setEditing(null)} />
      )}
      {saveAs && (
        <Modal title="Save reusable meal" onClose={() => setSaveAs(null)}>
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const r = savedMealSchema.safeParse({
                id: id(),
                name: savedName,
                type: saveAs.type,
                foods: saveAs.foods,
                notes: saveAs.notes,
              });
              if (!r.success) {
                notify(r.error.issues[0].message);
                return;
              }
              setSaving(true);
              if (
                await update(
                  (d) => ({ ...d, savedMeals: [...d.savedMeals, r.data] }),
                  "Meal template saved",
                )
              )
                setSaveAs(null);
              setSaving(false);
            }}
          >
            <Field label="Template name">
              <input
                required
                maxLength={120}
                value={savedName}
                onChange={(e) => setSavedName(e.target.value)}
              />
            </Field>
            <button className="primary full" disabled={saving}>
              Save template
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
