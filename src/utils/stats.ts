import type { Data, Workout } from "../database/schema";
import { datesEnding, shift, weekday } from "./dates";
export const setsIn = (w: Workout) =>
  w.exercises.reduce((n, e) => n + e.sets.length, 0);
export const volume = (w: Workout) =>
  w.exercises.reduce(
    (n, e) => n + e.sets.reduce((s, a) => s + a.reps * a.weight, 0),
    0,
  );
export function daily(d: Data, date: string) {
  const workouts = d.workouts.filter((w) => w.date === date),
    meals = d.meals.filter((m) => m.date === date),
    recovery = d.recovery.find((r) => r.date === date);
  const habits = d.habits.filter((h) => h.created <= date),
    done = habits.filter((h) =>
      d.habitLogs.some((l) => l.habitId === h.id && l.date === date && l.done),
    ).length;
  return {
    workouts,
    meals,
    recovery,
    habits,
    done,
    percent: habits.length ? Math.round((done / habits.length) * 100) : null,
  };
}
export function report(d: Data, end: string, count: number) {
  return datesEnding(end, count).map((date) => {
    const p = daily(d, date);
    return {
      date,
      label: count <= 7 ? weekday(date) : date.slice(5),
      sessions: p.workouts.length,
      sets: p.workouts.reduce((n, w) => n + setsIn(w), 0),
      volume: p.workouts.reduce((n, w) => n + volume(w), 0),
      meals: p.meals.length,
      sleep: p.recovery?.sleep ?? null,
      water: p.recovery?.water ?? null,
      habits: p.percent,
      rest: p.recovery?.rest ?? false,
    };
  });
}
export function exerciseNames(d: Data) {
  return [
    ...new Set(
      d.workouts.flatMap((w) =>
        w.exercises.map((e) => e.name.trim().toLowerCase()),
      ),
    ),
  ].sort();
}
export function exerciseHistory(d: Data, name: string) {
  return d.workouts
    .filter((w) =>
      w.exercises.some((e) => e.name.toLowerCase() === name.toLowerCase()),
    )
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((w) => {
      const sets = w.exercises
        .filter((e) => e.name.toLowerCase() === name.toLowerCase())
        .flatMap((e) => e.sets);
      return {
        date: w.date,
        weight: Math.max(...sets.map((s) => s.weight)),
        reps: Math.max(...sets.map((s) => s.reps)),
        sets: sets.length,
        volume: sets.reduce((n, s) => n + s.reps * s.weight, 0),
      };
    });
}
export function streak(d: Data, habitId: string, end: string) {
  const dates = new Set(
    d.habitLogs
      .filter((l) => l.habitId === habitId && l.done)
      .map((l) => l.date),
  );
  let cursor = end,
    count = 0;
  if (!dates.has(cursor)) cursor = shift(cursor, -1);
  while (dates.has(cursor)) {
    count++;
    cursor = shift(cursor, -1);
  }
  return count;
}
export function avg(nums: (number | null)[]) {
  const actual = nums.filter((n): n is number => n !== null);
  return actual.length
    ? actual.reduce((a, b) => a + b, 0) / actual.length
    : null;
}
