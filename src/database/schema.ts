import { z } from "zod";
const id = z.string().min(1).max(100);
const short = z.string().trim().min(1).max(120);
const notes = z.string().max(2000);
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const d = new Date(v + "T00:00:00Z");
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, "Invalid date");
export const kinds = [
  "Push",
  "Pull",
  "Legs",
  "Full body",
  "Mobility",
  "Other",
] as const;
export const mealTypes = [
  "Breakfast",
  "Lunch",
  "Pre-workout",
  "Post-workout",
  "Dinner",
  "Snacks",
] as const;
const set = z.object({
  id,
  reps: z.number().int().min(1).max(200),
  weight: z.number().min(0).max(1000),
  rest: z.number().int().min(0).max(3600),
});
const exercise = z.object({
  id,
  name: short,
  sets: z.array(set).min(1).max(30),
});
export const routineSchema = z.object({
  id,
  name: short,
  kind: z.enum(kinds),
  exercises: z
    .array(z.object({ name: short, sets: z.number().int().min(1).max(30) }))
    .min(1)
    .max(40),
});
export const workoutSchema = z.object({
  id,
  date: dateSchema,
  name: short,
  kind: z.enum(kinds),
  exercises: z.array(exercise).min(1).max(40),
  notes,
});
const nutrient = z.number().finite().min(0).max(100000).optional();
const food = z.object({
  servings: z.number().positive().max(10000).optional(),
  kcal: nutrient, protein: nutrient, carbs: nutrient, fat: nutrient,
  id, name: short, detail: z.string().max(160) });
export const mealSchema = z.object({
  id,
  date: dateSchema,
  type: z.enum(mealTypes),
  foods: z.array(food).min(1).max(40),
  notes,
});
export const savedMealSchema = z.object({
  id,
  name: short,
  type: z.enum(mealTypes),
  foods: z.array(food).min(1).max(40),
  notes,
});
export const recoverySchema = z.object({
  date: dateSchema,
  sleep: z.number().min(0).max(24).nullable(),
  water: z.number().min(0).max(20).nullable(),
  energy: z.enum(["Not recorded", "Low", "Steady", "High"]),
  soreness: z.enum(["Not recorded", "None", "Mild", "Moderate", "High"]),
  rest: z.boolean(),
  notes,
});
export const habitSchema = z.object({ id, name: short, created: dateSchema });
export const habitLogSchema = z.object({
  date: dateSchema,
  habitId: id,
  done: z.boolean(),
});
export const photoSchema = z.object({
  id,
  date: dateSchema,
  title: short,
  notes,
  src: z
    .string()
    .max(2_500_000)
    .regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/),
});
export const settingsSchema = z.object({
  energy: z.object({ age:z.number().int().min(18).max(78),kg:z.number().min(35).max(250),cm:z.number().min(130).max(220),sex:z.enum(["male","female"]),pal:z.number().min(1.4).max(2),goal:z.enum(["Maintain","Gain","Lose"]) }).optional(),
  heightCm: z.number().positive().max(300).optional(),
  ready: z.boolean().optional(),
  accent: z.string().optional(),
  name: short,
  diet: short,
  theme: z.enum(["dark", "light"]),
  weekStart: z.enum(["monday", "sunday"]),
});
export const dataSchema = z
  .object({
    voice: z
      .array(
        z.object({
          id,
          date: dateSchema,
          src: z.string().startsWith("data:audio/"),
        }),
      )
      .optional(),
    version: z.literal(1),
    settings: settingsSchema,
    routines: z.array(routineSchema),
    workouts: z.array(workoutSchema),
    meals: z.array(mealSchema),
    savedMeals: z.array(savedMealSchema),
    recovery: z.array(recoverySchema),
    habits: z.array(habitSchema),
    habitLogs: z.array(habitLogSchema),
    photos: z.array(photoSchema),
  })
  .superRefine((d, ctx) => {
    for (const [key, items] of Object.entries({
      routines: d.routines,
      workouts: d.workouts,
      meals: d.meals,
      savedMeals: d.savedMeals,
      habits: d.habits,
      photos: d.photos,
    })) {
      if (new Set(items.map((x) => x.id)).size !== items.length)
        ctx.addIssue({ code: "custom", path: [key], message: "Duplicate IDs" });
    }
    if (new Set(d.recovery.map((x) => x.date)).size !== d.recovery.length)
      ctx.addIssue({
        code: "custom",
        path: ["recovery"],
        message: "Duplicate recovery dates",
      });
    const habitIds = new Set(d.habits.map((x) => x.id));
    if (
      d.habitLogs.some((l) => !habitIds.has(l.habitId)) ||
      new Set(d.habitLogs.map((l) => l.date + "|" + l.habitId)).size !==
        d.habitLogs.length
    )
      ctx.addIssue({
        code: "custom",
        path: ["habitLogs"],
        message: "Invalid habit history",
      });
  });
export type Data = z.infer<typeof dataSchema>;
export type Workout = z.infer<typeof workoutSchema>;
export type Routine = z.infer<typeof routineSchema>;
export type Meal = z.infer<typeof mealSchema>;
export type SavedMeal = z.infer<typeof savedMealSchema>;
export type Recovery = z.infer<typeof recoverySchema>;
export type Habit = z.infer<typeof habitSchema>;
export type Photo = z.infer<typeof photoSchema>;
export type Kind = (typeof kinds)[number];
export type MealType = (typeof mealTypes)[number];
