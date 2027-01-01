import { useState } from "react";
import { Camera, Lock, Plus, Pencil } from "lucide-react";
import { useStore } from "../../database/Store";
import { id, niceDate, monthLabel } from "../../utils/dates";
import { preparePhoto } from "../../utils/export";
import type { Photo } from "../../database/schema";
import {
  Heading,
  Panel,
  Empty,
  Modal,
  Field,
  ConfirmDelete,
} from "../../components/ui";
export function Gallery({ date }: { date: string }) {
  const { data, update, notify } = useStore(),
    [edit, setEdit] = useState<Photo | null>(null),
    [view, setView] = useState<Photo | null>(null),
    [busy, setBusy] = useState(false),
    [saving, setSaving] = useState(false),
    [fileError, setFileError] = useState("");
  const months = [...new Set(data.photos.map((p) => p.date.slice(0, 7)))]
    .sort()
    .reverse();
  return (
    <>
      <Heading
        title="Milestone gallery"
        description="Keep private memories of your training journey."
        action={
          <button
            className="primary"
            onClick={() => {
              setFileError("");
              setEdit({ id: id(), date, title: "", notes: "", src: "" });
            }}
          >
            <Plus size={18} /> Add photo
          </button>
        }
      />
      <div className="callout privacy">
        <Lock size={20} />
        <div>
          <strong>Stored locally</strong>
          <p>
            Photos are resized on your device and never sent to a server. A JSON
            backup includes your photos, so keep it somewhere private.
          </p>
        </div>
      </div>
      {months.length ? (
        months.map((month) => (
          <Panel key={month} title={monthLabel(month)}>
            <div className="photo-grid">
              {data.photos
                .filter((p) => p.date.startsWith(month))
                .sort((a, b) => b.date.localeCompare(a.date))
                .map((p) => (
                  <article key={p.id} className="photo-card">
                    <button
                      className="photo-open"
                      aria-label={"View " + p.title}
                      onClick={() => setView(p)}
                    >
                      <img src={p.src} alt={p.title} loading="lazy" />
                    </button>
                    <div className="photo-info">
                      <div>
                        <strong>{p.title}</strong>
                        <p className="small muted">{niceDate(p.date)}</p>
                      </div>
                      <div className="row">
                        <button
                          className="icon-button"
                          aria-label="Edit photo"
                          onClick={() => {
                            setFileError("");
                            setEdit(p);
                          }}
                        >
                          <Pencil size={16} />
                        </button>
                        <ConfirmDelete
                          label={p.title}
                          onDelete={() =>
                            void update((d) => ({
                              ...d,
                              photos: d.photos.filter((x) => x.id !== p.id),
                            }))
                          }
                        />
                      </div>
                    </div>
                  </article>
                ))}
            </div>
          </Panel>
        ))
      ) : (
        <Panel>
          <Empty
            icon={<Camera size={28} />}
            title="Your gallery is empty"
            description="Save a photo of a training milestone, a place you exercise, or a meaningful moment."
          />
        </Panel>
      )}
      {edit && (
        <Modal
          title="Save a milestone"
          onClose={() => {
            if (!busy && !saving) setEdit(null);
          }}
        >
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!edit.src) {
                notify("Choose a photo first.");
                return;
              }
              setSaving(true);
              if (
                await update(
                  (d) => ({
                    ...d,
                    photos: [...d.photos.filter((x) => x.id !== edit.id), edit],
                  }),
                  "Photo saved locally",
                )
              )
                setEdit(null);
              setSaving(false);
            }}
          >
            <Field label="Photo">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                disabled={busy}
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  if (!f) return;
                  setBusy(true);
                  setFileError("");
                  try {
                    const src = await preparePhoto(f);
                    setEdit((p) => (p ? { ...p, src } : p));
                  } catch (error) {
                    setFileError(
                      error instanceof Error ? error.message : "Invalid image",
                    );
                  } finally {
                    setBusy(false);
                  }
                }}
              />
            </Field>
            {fileError && <p className="error">{fileError}</p>}
            {busy && <p>Preparing image…</p>}
            {edit.src && (
              <img
                className="photo-preview"
                src={edit.src}
                alt="Selected photo"
              />
            )}
            <Field label="Title">
              <input
                required
                maxLength={120}
                value={edit.title}
                onChange={(e) => setEdit({ ...edit, title: e.target.value })}
              />
            </Field>
            <Field label="Date">
              <input
                required
                type="date"
                value={edit.date}
                onChange={(e) => setEdit({ ...edit, date: e.target.value })}
              />
            </Field>
            <Field label="Notes">
              <textarea
                maxLength={2000}
                value={edit.notes}
                onChange={(e) => setEdit({ ...edit, notes: e.target.value })}
              />
            </Field>
            <button
              className="primary full"
              disabled={busy || saving || !edit.src}
            >
              Save privately
            </button>
          </form>
        </Modal>
      )}
      {view && (
        <Modal title={view.title} onClose={() => setView(null)}>
          <img className="photo-preview" src={view.src} alt={view.title} />
          <p className="muted">{niceDate(view.date)}</p>
          <p>{view.notes}</p>
        </Modal>
      )}
    </>
  );
}
