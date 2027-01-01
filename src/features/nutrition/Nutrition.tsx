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
const portions: Record<string, Pick<Food,"detail"|"kcal"|"protein"|"carbs"|"fat">> = {"Roti": {"detail": "1 plain, 35 g", "kcal": 105.0, "protein": 3.5, "carbs": 21.0, "fat": 1.0},
  "Rice": {"detail": "cooked, 100 g", "kcal": 130.0, "protein": 2.7, "carbs": 28.0, "fat": 0.3},
  "Dal": {"detail": "cooked, 150 g", "kcal": 165.0, "protein": 9.0, "carbs": 25.0, "fat": 3.0},
  "Paneer": {"detail": "100 g", "kcal": 265.0, "protein": 18.0, "carbs": 3.0, "fat": 21.0},
  "Soya chunks": {"detail": "dry, 30 g", "kcal": 104.0, "protein": 15.6, "carbs": 10.0, "fat": 0.2},
  "Milk": {"detail": "toned, 200 ml", "kcal": 120.0, "protein": 6.2, "carbs": 9.6, "fat": 6.0},
  "Curd": {"detail": "plain, 100 g", "kcal": 61.0, "protein": 3.5, "carbs": 4.7, "fat": 3.3},
  "Oats": {"detail": "dry, 40 g", "kcal": 152.0, "protein": 5.0, "carbs": 27.0, "fat": 3.0},
  "Banana": {"detail": "peeled, 100 g", "kcal": 89.0, "protein": 1.1, "carbs": 23.0, "fat": 0.3},
  "Roasted chana": {"detail": "30 g", "kcal": 112.0, "protein": 6.0, "carbs": 18.0, "fat": 2.0},
  "Rajma": {"detail": "boiled, 100 g", "kcal": 127.0, "protein": 8.7, "carbs": 23.0, "fat": 0.5},
  "Chole": {"detail": "curry, 150 g", "kcal": 240.0, "protein": 10.0, "carbs": 32.0, "fat": 8.0},
  "Sabzi": {"detail": "mixed veg, 100 g", "kcal": 95.0, "protein": 3.0, "carbs": 12.0, "fat": 4.0},
  "Poha": {"detail": "prepared, 150 g", "kcal": 225.0, "protein": 5.0, "carbs": 37.0, "fat": 6.0},
  "Upma": {"detail": "prepared, 150 g", "kcal": 210.0, "protein": 6.0, "carbs": 33.0, "fat": 6.0},
  "Idli": {"detail": "1 medium, 40 g", "kcal": 58.0, "protein": 2.0, "carbs": 12.0, "fat": 0.3},
  "Dosa": {"detail": "plain, 80 g", "kcal": 168.0, "protein": 4.0, "carbs": 27.0, "fat": 5.0},
  "Sprouts": {"detail": "raw mung, 100 g", "kcal": 30.0, "protein": 3.0, "carbs": 6.0, "fat": 0.2},
  "Fruit": {"detail": "mixed, 100 g", "kcal": 60.0, "protein": 0.6, "carbs": 14.0, "fat": 0.3},
  "Nuts": {"detail": "mixed, 30 g", "kcal": 180.0, "protein": 6.0, "carbs": 6.0, "fat": 15.0},
  "Aloo paratha": {"detail": "1 medium, 100 g", "kcal": 250.0, "protein": 6.0, "carbs": 38.0, "fat": 8.0},
  "Besan chilla": {"detail": "1 medium, 80 g", "kcal": 155.0, "protein": 7.0, "carbs": 18.0, "fat": 6.0},
  "Khichdi": {"detail": "cooked, 200 g", "kcal": 230.0, "protein": 8.0, "carbs": 39.0, "fat": 5.0},
  "Sambar": {"detail": "150 ml", "kcal": 95.0, "protein": 4.0, "carbs": 15.0, "fat": 2.0},
  "Dahi rice": {"detail": "150 g", "kcal": 185.0, "protein": 5.0, "carbs": 30.0, "fat": 5.0},
  "Vegetable pulao": {"detail": "150 g", "kcal": 230.0, "protein": 5.0, "carbs": 39.0, "fat": 6.0},
  "Moong dal": {"detail": "boiled, 100 g", "kcal": 105.0, "protein": 7.0, "carbs": 19.0, "fat": 0.4},
  "Rajma chawal": {"detail": "250 g", "kcal": 340.0, "protein": 12.0, "carbs": 59.0, "fat": 6.0},
  "Paneer bhurji": {"detail": "100 g", "kcal": 225.0, "protein": 14.0, "carbs": 6.0, "fat": 16.0},
  "Tofu": {"detail": "firm, 100 g", "kcal": 144.0, "protein": 17.0, "carbs": 3.0, "fat": 9.0},
  "Peanuts": {"detail": "30 g", "kcal": 170.0, "protein": 8.0, "carbs": 5.0, "fat": 14.0},
  "Peanut butter": {"detail": "16 g", "kcal": 95.0, "protein": 4.0, "carbs": 3.0, "fat": 8.0},
  "Ghee": {"detail": "5 g", "kcal": 45.0, "protein": 0.0, "carbs": 0.0, "fat": 5.0},
  "Oil": {"detail": "5 g", "kcal": 45.0, "protein": 0.0, "carbs": 0.0, "fat": 5.0},
  "Chai": {"detail": "milk and sugar, 150 ml", "kcal": 80.0, "protein": 2.0, "carbs": 12.0, "fat": 2.5},
  "Lassi": {"detail": "sweet, 200 ml", "kcal": 190.0, "protein": 6.0, "carbs": 28.0, "fat": 6.0},
  "Apple": {"detail": "100 g", "kcal": 52.0, "protein": 0.3, "carbs": 14.0, "fat": 0.2},
  "Mango": {"detail": "100 g", "kcal": 60.0, "protein": 0.8, "carbs": 15.0, "fat": 0.4},
  "Boiled potato": {"detail": "100 g", "kcal": 87.0, "protein": 2.0, "carbs": 20.0, "fat": 0.1},
  "Dalia": {"detail": "cooked in water, 150 g", "kcal": 125.0, "protein": 4.5, "carbs": 28.0, "fat": 0.4}};
const foods=Object.keys(portions);
const aliases:Record<string,string>={
 chapati:"Roti",chapatti:"Roti",phulka:"Roti",rotis:"Roti",chapatis:"Roti",rotiyan:"Roti",रोटी:"Roti",
 chawal:"Rice",चावल:"Rice","cooked rice":"Rice",dahi:"Curd",दही:"Curd",doodh:"Milk",dudh:"Milk",दूध:"Milk",
 kela:"Banana",bananas:"Banana",daal:"Dal",दाल:"Dal",पनीर:"Paneer",tea:"Chai",चाय:"Chai",aloo:"Boiled potato",
 "besan cheela":"Besan chilla","soya chunk":"Soya chunks",idlis:"Idli",dosas:"Dosa",seb:"Apple",aam:"Mango",sabji:"Sabzi"
};
function parseFood(raw:string){
 const s=raw.trim().toLowerCase().replace(/\s+/g," ");
 const match=s.match(/^(\d+(?:\.\d+)?)\s*(kg|grams?|gms?|g|ml|litres?|l|pieces?|pcs?|servings?|x)?\s+(.+)$/);
 const tail=s.match(/^(.+?)\s+(\d+(?:\.\d+)?)\s*(kg|grams?|gms?|g|ml|litres?|l|pieces?|pcs?|servings?|x)?$/);
 const key=(match?.[3]??tail?.[1]??s).trim();
 const name=foods.find(n=>n.toLowerCase()===key)??(Object.hasOwn(aliases,key)?aliases[key]:undefined);
 if(!name)return null;
 const ref=portions[name],q=Number(match?.[1]??tail?.[2]??1),unit=match?.[2]??tail?.[3]??"";
 let servings=q;
 if(/^[gkml]/.test(unit)){
   const base=ref.detail.match(/(\d+) (g|ml)$/);
   if(!base||base[2]!==(/^[ml]/.test(unit)?"ml":"g"))return null;
   servings=q*(unit==="kg"||unit.startsWith("l")?1000:1)/Number(base[1]);
 }
 if(servings<0.001||servings>10000)return null;
 return {name,...ref,servings:Number(servings.toFixed(6))};
}

type Profile = NonNullable<ReturnType<typeof useStore>["data"]["settings"]["energy"]>;
function Planner({items}:{items:Food[]}) {
  const {data, update}=useStore();
  const p=data.settings.energy;
  const [edit,setEdit]=useState(false);
  const bmr=p?10*p.kg+6.25*p.cm-5*p.age+(p.sex==="male"?5:-161):0;
  const maintenance=p?Math.round(bmr*p.pal):0;
  const bmi=p?p.kg/(p.cm/100)**2:0;
  const change=p && p.age>=20 && p.age<65 && bmi>=18.5 && bmi<40;
  const gain=change && bmi<25 ? maintenance+300:null;
  const loss=change && bmi>=25 && maintenance>=2300 ? maintenance-250:null;
  const goal=p?.goal==="Gain"?gain:p?.goal==="Lose"?loss:maintenance;
  const logged=items.reduce((n,f)=>n+(f.kcal??0)*(f.servings??1),0);
  return <Panel title="Your calorie dashboard" subtitle="Daily estimates · kcal">
    {p && <>
      <p className="small muted">{p.age} years · {p.cm} cm · {p.kg} kg · Activity ×{p.pal}</p>
      <div className="editor-block compact">
        <strong>{p.goal} · {goal===null?"Individual advice needed":goal+" kcal/day"}</strong>
        <p>Logged on selected day: {items.some(f=>f.kcal!=null)?Math.round(logged)+" kcal":"—"} {items.some(f=>f.kcal==null)?"(incomplete)":""}</p>
        {goal && items.length>0 && items.every(f=>f.kcal!=null) && <progress style={{width:"100%",accentColor:"currentColor"}} aria-label="Logged energy compared with estimate" value={Math.min(logged,goal)} max={goal}/>}
      </div>
      {Object.entries({"Resting (BMR estimate)":Math.round(bmr),"Maintenance (TDEE)":maintenance,"Gradual gain":gain,"Gradual loss":loss}).map(([name,value])=>
        <div key={name} className="mini-row"><span>{name}</span><strong>{value??"See note"}</strong></div>)}
      <p className="small muted">Rough estimates, not daily limits. For goals without an estimate, ask a registered dietitian. BMI alone cannot tell whether a change is appropriate.</p>
      <details><summary>How estimates work</summary>
        <p>Mifflin–St Jeor resting energy × activity estimates maintenance. Activity includes workouts. Do not add exercise twice.</p>
        <p>App defaults for ages 20–64 only: gain adds 300 for BMI 18.5–24.99, loss subtracts 250 for BMI 25–39.99 and maintenance of at least 2300. These are conservative app rules, not medical thresholds. At 18–19 or 65+ only resting and maintenance estimates are shown.</p>
      </details>
    </>}
    <button className="secondary full" onClick={()=>setEdit(true)}>{p?"Edit calorie profile":"Calculate my calories"}</button>
    {edit && <Modal title="Calorie calculator" onClose={()=>setEdit(false)}>
      <form onSubmit={async e=>{
        e.preventDefault();
        const f=new FormData(e.currentTarget);
        const energy:Profile={age:Number(f.get("age")),cm:Number(f.get("cm")),kg:Number(f.get("kg")),sex:f.get("sex") as Profile["sex"],pal:Number(f.get("pal")),goal:f.get("goal") as Profile["goal"]};
        if(await update(d=>({...d,settings:{...d.settings,energy}}),"Calorie profile saved"))setEdit(false);
      }}>
        <p>For adults 18–78. Skip this tool during pregnancy, breastfeeding, eating disorder recovery or medical nutrition treatment.</p>
        <div className="form-grid">
        <Field label="Age in years"><input name="age" type="number" min="18" max="78" required defaultValue={p?.age}/></Field>
        <Field label="Weight (kg)"><input name="kg" type="number" min="35" max="250" step="0.1" required defaultValue={p?.kg}/></Field>
        <Field label="Height (cm)"><input name="cm" type="number" min="130" max="220" step="0.1" required defaultValue={p?.cm??data.settings.heightCm}/></Field>
        <Field label="Sex for equation"><select name="sex" required defaultValue={p?.sex??""}><option value="">Choose</option><option value="male">Male</option><option value="female">Female</option></select></Field>
        </div>
        <Field label="Usual activity"><select name="pal" required defaultValue={p?.pal??""}><option value="">Choose</option><option value="1.4">Mostly seated</option><option value="1.6">Light · daily walking</option><option value="1.8">Active · regular sports</option><option value="2">Very active · physical job</option></select></Field>
        <Field label="Weight goal"><select name="goal" defaultValue={p?.goal??"Maintain"}>{["Maintain","Gain","Lose"].map(g=><option key={g}>{g}</option>)}</select></Field>
        <button className="primary full" type="submit">Save and calculate</button>
      </form>
    </Modal>}
  </Panel>
}
type Food = Meal["foods"][number];
const labels = {kcal:"Calories (kcal)", protein:"Protein (g)", carbs:"Carbs (g)", fat:"Fat (g)"};
const keys = Object.keys(labels) as (keyof typeof labels)[];
function Totals({items}: {items: Food[]}) {
  return <div>{keys.map(k => {
    const logged = items.filter(f => f[k] != null);
    const total = logged.reduce((sum,f) => sum + f[k]! * (Number.isFinite(f.servings) ? f.servings! : 1),0);
    return <div key={k} className="row justify">
      <span>{labels[k]}</span>
      <strong>{logged.length ? Number(total.toFixed(2)) : "—"}
      {logged.length > 0 && logged.length < items.length && " (partial)"}</strong>
    </div>
  })}</div>
}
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
    [search,setSearch] = useState(""),
    [m, setM] = useState(value),
    [saving, setSaving] = useState(false);
  const parts=search.split(/[,;+]|\s+(?:and|aur)\s+/i).map(x=>x.trim()).filter(Boolean);
  const parsed=parts.map(parseFood);
  const ready=parts.length>0&&parsed.every(Boolean);
  function addQuick(){
    if(!ready)return;
    const kept=m.foods.filter(f=>f.name.trim()||f.detail||keys.some(k=>f[k]!=null));
    if(kept.length+parsed.length>40){notify("Maximum 40 foods per meal");return}
    setM({...m,foods:[...kept,...parsed.map(f=>({...f!,id:id()}))]});
    setSearch("");
  }
  return (
    <Modal title="Meal journal" onClose={onClose}>
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if(search.trim()){notify("Add the searched foods or clear search before saving.");return}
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
        <div className="editor-block compact">
          <Field label="Search foods">
            <input type="search" value={search} placeholder="2 roti + 150 g rice + dal" onChange={e=>setSearch(e.target.value)}
             onKeyDown={e=>{if(e.key==="Enter"){e.preventDefault();addQuick()}}}/>
          </Field>
          {search.trim() ? <div aria-live="polite">
            {parts.map((s,i)=>{
              const f=parsed[i];
              return f?<div key={i} className="mini-row"><span>{f.name} · {Number(f.servings.toFixed(3))} × {f.detail}</span><strong>{Number((f.kcal!*f.servings).toFixed(1))} kcal</strong></div>:
              <p key={i}>No match for “{s}”. Try a listed food with its serving, g or ml, or add a custom food below.</p>
            })}
            {ready && <Totals items={parsed.map((f,i)=>({...f!,id:String(i)}))}/>}
            <button type="button" className="primary full" disabled={!ready} onClick={addQuick}>Add to meal</button>
          </div>:<small>Type foods separated by + or commas. Counts use the listed portion. Values are estimates.</small>}
        </div>
        <label className="field">
          <span>Common vegetarian foods</span>
          <select
            value=""
            onChange={(e) => {
              const food = e.target.value;
              if (!food) return;
              setSearch("");
              setM((v) => ({
                ...v,
                foods:
                  v.foods.length === 1 && !v.foods[0].name
                    ? [{ ...v.foods[0], name: food, servings:1, ...portions[food] }]
                    : v.foods.length >= 40
                      ? v.foods
                      : [...v.foods, { id: id(), name: food, servings:1, ...portions[food] }],
              }));
            }}
          >
            <option value="">Choose to add…</option>
            {foods.filter(f=>(f+" "+(({Roti:"chapati phulka",Rice:"chawal",Curd:"dahi",Milk:"doodh",Banana:"kela",Dal:"daal"} as Record<string,string>)[f]??"")).toLowerCase().includes(search.trim().toLowerCase())).map((f) => (
              <option key={f} value={f}>{f} · {portions[f].detail}</option>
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
                        x.id === f.id ? renameFood(x,e.target.value) : x,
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
            <Field label="Servings">
              <input type="number" required min="0.001" max="10000" step="any" value={f.servings===undefined?1:Number.isNaN(f.servings)?"":f.servings}
                onChange={e=>setM({...m,foods:m.foods.map(x=>x===f?{...x,servings:e.target.valueAsNumber}:x)})}/>
            </Field>
            <p className="small muted">Per serving · {f.detail || "custom portion"}. Presets are rough estimates. Adjust to your recipe or label.</p>
            {keys.map(k=><Field key={k} label={labels[k]}>
              <input type="number" min="0" max="100000" step="any" placeholder="Optional"
                value={f[k] ?? ""} onChange={e=>setM({...m,foods:m.foods.map(x=>x===f?{...x,[k]:e.target.value===""?undefined:e.target.valueAsNumber}:x)})}/>
            </Field>)}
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
        <strong>Meal totals</strong><Totals items={m.foods}/>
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
      <Planner items={today.flatMap(m=>m.foods)}/>
      <Panel title="Daily nutrition" subtitle="Only entered values count. A dash means no data.">
        <Totals items={today.flatMap(m=>m.foods)}/>
      </Panel>
      <details><summary>Nutrition history · last 7 logged days</summary>
        {Array.from(new Set(data.meals.map(m=>m.date))).sort().reverse().slice(0,7).map(day=>
          <Panel key={day} title={niceDate(day)}><Totals items={data.meals.filter(m=>m.date===day).flatMap(m=>m.foods)}/></Panel>)}
      </details>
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
                    <Totals items={m.foods}/>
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
function renameFood(x:Food,name:string):Food{
 const match=parseFood(name);
 if(match)return {...x,...match,name};
 if(parseFood(x.name))return {id:x.id,name,detail:"",servings:1};
 return {...x,name};
}
