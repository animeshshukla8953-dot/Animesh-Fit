import { dataSchema, type Data } from "../database/schema";
export function csv(rows: (string | number | boolean | null)[][]) {
  return rows
    .map((row) =>
      row
        .map((value) => {
          let s = value === null ? "" : String(value);
          if (typeof value === "string" && /^[\s\u0000-\u001f]*[=+\-@]/.test(s))
            s = "'" + s;
          return '"' + s.replaceAll('"', '""') + '"';
        })
        .join(","),
    )
    .join("\r\n");
}
export function makeCSV(data: Data, type: "workouts" | "meals" | "recovery") {
  if (type === "workouts")
    return csv([
      [
        "Date",
        "Workout",
        "Type",
        "Exercise",
        "Set",
        "Reps",
        "Weight (kg)",
        "Rest (seconds)",
        "Notes",
      ],
      ...data.workouts.flatMap((w) =>
        w.exercises.flatMap((e) =>
          e.sets.map((s, i) => [
            w.date,
            w.name,
            w.kind,
            e.name,
            i + 1,
            s.reps,
            s.weight,
            s.rest,
            w.notes,
          ]),
        ),
      ),
    ]);
  if (type === "meals")
    return csv([
      ["Date", "Meal", "Food", "Details", "Notes"],
      ...data.meals.flatMap((m) =>
        m.foods.map((f) => [m.date, m.type, f.name, f.detail, m.notes]),
      ),
    ]);
  return csv([
    [
      "Date",
      "Sleep (hours)",
      "Water (litres)",
      "Energy",
      "Soreness",
      "Rest day",
      "Notes",
    ],
    ...data.recovery.map((r) => [
      r.date,
      r.sleep,
      r.water,
      r.energy,
      r.soreness,
      r.rest,
      r.notes,
    ]),
  ]);
}
export function download(filename: string, body: string, type: string) {
  if (window.Fit) {
    window.Fit.save(filename, body);
    return;
  }
  const url = URL.createObjectURL(new Blob([body], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function parseBackup(file: File) {
  if (file.size > 100 * 1024 * 1024) throw new Error("Backup is over 100 MB");
  return dataSchema.parse(JSON.parse(await file.text()));
}
export async function preparePhoto(file: File): Promise<string> {
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    throw new Error("Choose a JPEG, PNG or WebP image.");
  if (file.size > 20 * 1024 * 1024) throw new Error("Image is over 20 MB.");
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const factor = Math.min(1, 1200 / Math.max(img.width, img.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(img.width * factor));
    canvas.height = Math.max(1, Math.round(img.height * factor));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not process image.");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.82);
  } finally {
    URL.revokeObjectURL(url);
  }
}
