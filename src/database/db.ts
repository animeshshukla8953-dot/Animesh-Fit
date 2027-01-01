import { dataSchema, type Data } from "./schema";
import { day, id } from "../utils/dates";
const DB = "animesh-fit-data",
  STORE = "app",
  KEY = "snapshot";
let opening: Promise<IDBDatabase> | undefined;
function open() {
  if (!opening)
    opening = new Promise((resolve, reject) => {
      const request = indexedDB.open(DB, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains(STORE))
          request.result.createObjectStore(STORE);
      };
      request.onsuccess = () => {
        const db = request.result;
        db.onversionchange = () => {
          db.close();
          opening = undefined;
        };
        resolve(db);
      };
      request.onerror = () => {
        opening = undefined;
        reject(request.error);
      };
      request.onblocked = () => {
        opening = undefined;
        reject(new Error("Database is busy. Close other app tabs and reload."));
      };
    });
  return opening;
}
export function freshData(): Data {
  return {
    version: 1,
    settings: {
      name: "Animesh",
      diet: "Vegetarian",
      theme: "dark",
      weekStart: "monday",
    },
    routines: [],
    workouts: [],
    meals: [],
    savedMeals: [],
    recovery: [],
    habits: [
      "Movement or rest",
      "Regular balanced meals",
      "Hydration",
      "Wind-down routine",
      "Gentle stretching",
    ].map((name) => ({ id: id(), name, created: day() })),
    habitLogs: [],
    photos: [],
  };
}
export async function readData(): Promise<Data> {
  const db = await open();
  const result = await new Promise<unknown>((resolve, reject) => {
    const tx = db.transaction(STORE, "readonly");
    const r = tx.objectStore(STORE).get(KEY);
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
    tx.onabort = () => reject(tx.error);
  });
  if (result === undefined) {
    const initial = freshData();
    await saveData(initial);
    return initial;
  }
  return dataSchema.parse(result);
}
export async function saveData(data: Data): Promise<Data> {
  const checked = dataSchema.parse(data),
    db = await open();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    tx.objectStore(STORE).put(checked, KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("Write aborted"));
  });
  return checked;
}
export async function mutateData(updater: (data: Data) => Data): Promise<Data> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE, "readwrite");
    const store = tx.objectStore(STORE);
    const r = store.get(KEY);
    let next: Data;
    r.onsuccess = () => {
      try {
        next = dataSchema.parse(
          updater(
            r.result === undefined ? freshData() : dataSchema.parse(r.result),
          ),
        );
        store.put(next, KEY);
      } catch (error) {
        tx.abort();
        reject(error);
      }
    };
    r.onerror = () => reject(r.error);
    tx.oncomplete = () => resolve(next);
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error("Write aborted"));
  });
}
