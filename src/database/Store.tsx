import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  type ReactNode,
} from "react";
import { readData, mutateData } from "./db";
import type { Data } from "./schema";
interface Store {
  data: Data;
  update: (fn: (d: Data) => Data, message?: string) => Promise<boolean>;
  notify: (message: string) => void;
}
const Context = createContext<Store | null>(null);
let broadcast: BroadcastChannel | undefined;
try {
  broadcast = new BroadcastChannel("animesh-fit-updates");
} catch {
  /* unsupported browser */
}
export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Data | null>(null),
    [error, setError] = useState(""),
    [message, setMessage] = useState("");
  const notify = useCallback((msg: string) => setMessage(msg), []);
  const load = useCallback(
    () =>
      readData()
        .then((d) => {
          setData(d);
          setError("");
        })
        .catch((e) =>
          setError(
            e instanceof Error ? e.message : "Could not open local storage",
          ),
        ),
    [],
  );
  useEffect(() => {
    void load();
    const fn = () => void load();
    broadcast?.addEventListener("message", fn);
    return () => broadcast?.removeEventListener("message", fn);
  }, [load]);
  useEffect(() => {
    if (!message) return;
    const timeout = setTimeout(() => setMessage(""), 4500);
    return () => clearTimeout(timeout);
  }, [message]);
  const update = useCallback(
    async (fn: (d: Data) => Data, msg = "Saved on this device") => {
      try {
        const saved = await mutateData(fn);
        setData(saved);
        broadcast?.postMessage("changed");
        notify(msg);
        return true;
      } catch (e) {
        notify(
          "Could not save: " +
            (e instanceof Error ? e.message : "Storage unavailable"),
        );
        return false;
      }
    },
    [notify],
  );
  if (error)
    return (
      <div className="boot">
        <h1>Could not load your data</h1>
        <p>{error}</p>
        <button onClick={load}>Retry</button>
        <p>Existing local records have not been erased.</p>
      </div>
    );
  if (!data)
    return (
      <div className="boot">
        <div className="loader" />
        <h1>ANIMESH FIT</h1>
        <p>Opening your local journal…</p>
      </div>
    );
  return (
    <Context.Provider value={{ data, update, notify }}>
      {children}
      {message && (
        <div className="toast" role="status">
          <span>{message}</span>
          <button
            className="ghost"
            onClick={() => setMessage("")}
            aria-label="Dismiss message"
          >
            ×
          </button>
        </div>
      )}
    </Context.Provider>
  );
}
export function useStore() {
  const c = useContext(Context);
  if (!c) throw new Error("Store missing");
  return c;
}
