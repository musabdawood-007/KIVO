import { NotebookPen, Plus, Trash2 } from "lucide-react";
import { useMemo, useState, type ChangeEvent } from "react";
import { ModulePage } from "@/components/module/ModulePage";
import { Button } from "@/components/ui/Button";
import { Toolbar } from "@/components/module/Toolbar";
import { useItems } from "@/hooks/useItems";
import { useNewItemShortcut } from "@/hooks/useNewItemShortcut";
import type { NoteData } from "@shared/types";

interface FolderDef {
  id: string;
  label: string;
  count?: number;
}

function buildFolders(notes: { data: NoteData }[]): FolderDef[] {
  const counts = new Map<string, number>();
  for (const note of notes) {
    const key = note.data.folder ?? "Unfiled";
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }
  return [
    { id: "all", label: "All notes" },
    ...Array.from(counts.entries()).map(([name, count]) => ({ id: name, label: name, count })),
  ];
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return date.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/**
 * Screen 10 — Notes.
 * Folders are derived from the note records, clicking a note loads it in
 * the preview and edits persist back to the database.
 */
export function NotesView() {
  const notes = useItems<NoteData>("notes");

  const [query, setQuery] = useState("");
  const [folder, setFolder] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Create form state
  const [newTitle, setNewTitle] = useState("");
  const [newFolder, setNewFolder] = useState("Inbox");
  const [newBody, setNewBody] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  useNewItemShortcut(() => setShowCreate(true));
  const [saving, setSaving] = useState(false);

  // Edit draft for the selected note
  const [draftTitle, setDraftTitle] = useState("");
  const [draftBody, setDraftBody] = useState("");
  const [editBusy, setEditBusy] = useState(false);

  const folders = useMemo(() => buildFolders(notes.items), [notes.items]);

  const filtered = useMemo(() => {
    let list = notes.items;
    if (folder !== "all") {
      list = list.filter((note) => (note.data.folder ?? "Unfiled") === folder);
    }
    if (query.trim()) {
      const queryText = query.trim().toLowerCase();
      list = list.filter(
        (note) =>
          note.data.title.toLowerCase().includes(queryText) ||
          note.data.body.toLowerCase().includes(queryText),
      );
    }
    return list;
  }, [notes.items, folder, query]);

  const selected = useMemo(
    () => notes.items.find((note) => note.id === selectedId) ?? null,
    [notes.items, selectedId],
  );

  if (notes.loading && !notes.loaded) {
    return (
      <ModulePage icon={NotebookPen} title="Notes" subtitle="A quiet space for ideas, references and working documents." action={null}>
        Loading…
      </ModulePage>
    );
  }
  if (notes.error) {
    return (
      <ModulePage icon={NotebookPen} title="Notes" subtitle="A quiet space for ideas, references and working documents." action={null}>
        <p className="mt-[clamp(18px,3vh,28px)] text-sm text-muted">
          {notes.error} —{" "}
          <button type="button" className="underline hover:text-foreground" onClick={() => void notes.reload()}>
            Retry
          </button>
        </p>
      </ModulePage>
    );
  }

  function selectNote(id: string) {
    setSelectedId(id);
    const note = notes.items.find((item) => item.id === id);
    if (note) {
      setDraftTitle(note.data.title);
      setDraftBody(note.data.body);
    }
  }

  async function handleCreate() {
    if (!newTitle.trim()) return;
    setSaving(true);
    try {
      const record = await notes.create({
        title: newTitle.trim(),
        body: newBody.trim(),
        folder: newFolder || undefined,
      });
      setNewTitle("");
      setNewBody("");
      setShowCreate(false);
      selectNote(record.id);
    } finally {
      setSaving(false);
    }
  }

  async function handleSaveEdit() {
    if (!selected || !selectedId) return;
    setEditBusy(true);
    try {
      await notes.update(selectedId, { ...selected.data, title: draftTitle.trim() || selected.data.title, body: draftBody });
    } finally {
      setEditBusy(false);
    }
  }

  function handleDelete(id: string) {
    void notes.remove(id);
    if (selectedId === id) {
      setSelectedId(null);
      setDraftTitle("");
      setDraftBody("");
    }
  }

  return (
    <ModulePage
      icon={NotebookPen}
      title="Notes"
      subtitle="A quiet space for ideas, references and working documents."
      action={
        <Button size="sm" className="min-w-[150px]" onClick={() => setShowCreate((v) => !v)}>
          <Plus className="h-4 w-4" strokeWidth={2} />
          {showCreate ? "Cancel" : "New note"}
        </Button>
      }
    >
      <div className="mt-[clamp(16px,2.6vh,26px)]">
        <Toolbar placeholder="Search notes..." search={query} onSearchChange={setQuery} />
      </div>

      {showCreate && (
        <div className="mt-[clamp(16px,2.6vh,26px)] rounded-card border border-line bg-surface p-6">
          <h2 className="text-[17px] font-semibold text-foreground">New note</h2>
          <div className="mt-4 grid grid-cols-1 gap-4 min-[640px]:grid-cols-2">
            <Input2 label="Title" value={newTitle} onChange={(event) => setNewTitle(event.target.value)} placeholder="Note title" />
            <Input2 label="Folder" value={newFolder} onChange={(event) => setNewFolder(event.target.value)} placeholder="Folder name" />
            <div className="col-span-2 flex flex-col gap-2">
              <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground">Body</label>
              <textarea
                value={newBody}
                onChange={(event) => setNewBody(event.target.value)}
                rows={3}
                className="w-full rounded-control border border-line bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
              />
            </div>
          </div>
          <div className="mt-5 flex items-center gap-3">
            <Button size="sm" onClick={() => void handleCreate()} disabled={saving || !newTitle.trim()}>
              {saving ? "Saving…" : "Create note"}
            </Button>
            <Button size="sm" variant="secondary" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* Folders · Recent notes · Preview */}
      <div className="mt-[clamp(16px,2.6vh,26px)] grid min-h-0 flex-1 grid-cols-1 gap-[clamp(14px,1.6vw,22px)] min-[1100px]:grid-cols-[clamp(190px,16vw,220px)_clamp(280px,26vw,350px)_minmax(0,1fr)]">
        {/* Folders */}
        <nav className="rounded-card border border-line bg-surface px-5 py-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Folders</p>
          <ul className="mt-5 flex flex-col">
            {folders.map((folderDef) => (
              <li key={folderDef.id}>
                <button
                  type="button"
                  onClick={() => setFolder(folderDef.id)}
                  className={`flex w-full items-center justify-between rounded-control px-2.5 py-2.5 text-left text-sm transition-colors ${
                    folder === folderDef.id
                      ? "bg-sunken text-foreground"
                      : "text-foreground hover:bg-hover"
                  }`}
                >
                  <span>{folderDef.label}</span>
                  {folderDef.count !== undefined && (
                    <span className="text-muted">· {folderDef.count}</span>
                  )}
                </button>
              </li>
            ))}
          </ul>
        </nav>

        {/* Recent notes */}
        <section className="min-h-0 overflow-y-auto rounded-card border border-line bg-surface px-5 py-6">
          <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">Recent notes</p>
          <ul className="mt-5 flex flex-col gap-6">
            {filtered.length === 0 && (
              <li className="text-sm text-muted">No notes here yet.</li>
            )}
            {filtered.map((note) => (
              <li key={note.id}>
                <button type="button" onClick={() => selectNote(note.id)} className="block w-full text-left">
                  <span className="block text-sm font-medium text-foreground">{note.data.title}</span>
                  <span className="mt-1.5 block text-[12px] text-muted">
                    {formatDate(note.updatedAt)} · {note.data.folder ?? "Unfiled"}
                  </span>
                  <span className="mt-2 block text-[13px] text-subtle line-clamp-2">
                    {note.data.body.slice(0, 90) || "No content yet."}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>

        {/* Preview */}
        <article className="flex min-h-0 flex-col overflow-y-auto rounded-card border border-line bg-surface px-[clamp(20px,2.4vw,32px)] py-[clamp(20px,2.6vh,30px)]">
          {selected ? (
            <>
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <h2 className="text-[clamp(22px,2vw,26px)] font-semibold tracking-tight text-foreground">
                    {draftTitle || "Untitled"}
                  </h2>
                  <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted">
                    {selected.data.folder ?? "Unfiled"} · Updated {formatDate(selected.updatedAt)}
                  </p>
                </div>
                <button
                  type="button"
                  aria-label="Delete note"
                  onClick={() => handleDelete(selected.id)}
                  className="shrink-0 rounded-control p-1 text-muted transition-colors hover:bg-hover hover:text-danger"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                </button>
              </div>

              <div className="mt-4 h-px w-full bg-line/40" />

              <div className="mt-6 flex flex-col gap-4">
                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground">Title</label>
                  <input
                    type="text"
                    value={draftTitle}
                    onChange={(event) => setDraftTitle(event.target.value)}
                    className="h-11 w-full rounded-control border border-line bg-background px-4 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground">Body</label>
                  <textarea
                    value={draftBody}
                    onChange={(event) => setDraftBody(event.target.value)}
                    rows={8}
                    className="w-full rounded-control border border-line bg-background px-4 py-3 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-5 flex items-center gap-3">
                <Button size="sm" onClick={() => void handleSaveEdit()} disabled={editBusy}>
                  {editBusy ? "Saving…" : "Save changes"}
                </Button>
                {draftTitle !== selected.data.title || draftBody !== selected.data.body ? (
                  <span className="text-[12px] text-muted">Unsaved changes</span>
                ) : (
                  <span className="text-[12px] text-muted">Saved</span>
                )}
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
              <NotebookPen className="h-8 w-8 text-muted" strokeWidth={1.5} />
              <p className="text-sm text-muted">Select a note to read and edit it.</p>
            </div>
          )}
        </article>
      </div>
    </ModulePage>
  );
}

/** Minimal labelled input used by the note create form. */
function Input2(props: {
  label: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  placeholder: string;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label className="text-[11px] font-semibold uppercase tracking-[0.08em] text-foreground">{props.label}</label>
      <input
        type="text"
        value={props.value}
        placeholder={props.placeholder}
        onChange={props.onChange}
        className="h-11 w-full rounded-control border border-line bg-background px-4 text-sm text-foreground placeholder:text-muted focus:border-primary focus:outline-none"
      />
    </div>
  );
}
