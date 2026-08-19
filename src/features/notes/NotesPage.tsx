import { useEffect, useMemo, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  AlertCircle,
  Bold,
  CheckCircle2,
  FilePlus2,
  Italic,
  MoreVertical,
  Search,
  Strikethrough,
  Trash2,
} from "lucide-react";
import { foldersCommands, type Folder } from "../../lib/commands/folders";
import { notesCommands, type Note } from "../../lib/commands/notes";

const ALL_NOTES_ID = "all-notes";
const INBOX_ID = "00000000-0000-7000-8000-000000000001";
const EMPTY_DOCUMENT = { type: "doc", content: [{ type: "paragraph" }] };

type SaveState = "idle" | "saving" | "saved" | "error";

export function NotesPage() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [activeId, setActiveId] = useState<string>();
  const [title, setTitle] = useState("Untitled note");
  const [draftFolderId, setDraftFolderId] = useState(INBOX_ID);
  const [dirty, setDirty] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFolderId, setSelectedFolderId] = useState(ALL_NOTES_ID);
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [saveMessage, setSaveMessage] = useState("Everything is saved locally.");
  const [loadMessage, setLoadMessage] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [openCardMenuId, setOpenCardMenuId] = useState<string>();
  const [isHeaderMenuOpen, setIsHeaderMenuOpen] = useState(false);
  const [isDeletingNoteId, setIsDeletingNoteId] = useState<string>();

  const active = notes.find((note) => note.id === activeId);
  const selectedFolder =
    selectedFolderId === ALL_NOTES_ID
      ? undefined
      : folders.find((folder) => folder.id === selectedFolderId);

  const visibleNotes = useMemo(
    () =>
      notes.filter((note) => {
        const matchesFolder =
          selectedFolderId === ALL_NOTES_ID || note.folderId === selectedFolderId;
        const query = searchQuery.trim().toLowerCase();
        const matchesQuery =
          !query ||
          note.title.toLowerCase().includes(query) ||
          note.contentText.toLowerCase().includes(query);
        return matchesFolder && matchesQuery;
      }),
    [notes, searchQuery, selectedFolderId],
  );

  useEffect(() => {
    if (!visibleNotes.length) {
      setActiveId(undefined);
      return;
    }

    if (!activeId || !visibleNotes.some((note) => note.id === activeId)) {
      setActiveId(visibleNotes[0].id);
    }
  }, [activeId, visibleNotes]);

  const editor = useEditor({
    extensions: [StarterKit],
    content: "<p></p>",
    editorProps: { attributes: { class: "note-editor" } },
    onUpdate: () => setDirty(true),
  });

  const refreshFolders = () =>
    foldersCommands.list().then(setFolders).catch(() => undefined);

  useEffect(() => {
    if (!isTauri()) {
      setIsLoading(false);
      return;
    }

    let cancelled = false;

    const loadWorkspace = async () => {
      setIsLoading(true);
      setLoadMessage("");

      try {
        const [loadedFolders, loadedNotes] = await Promise.all([
          foldersCommands.list(),
          notesCommands.list(),
        ]);
        if (cancelled) return;

        setFolders(loadedFolders);
        setNotes(loadedNotes);
        setActiveId((current) => current ?? loadedNotes[0]?.id);
        setSaveState("saved");
        setSaveMessage("Everything is saved locally.");
      } catch {
        if (cancelled) return;
        setLoadMessage(
          "Emor could not load your notes. Restart the desktop app and try again.",
        );
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void loadWorkspace();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!editor || !activeId) return;

    const nextActive = notes.find((note) => note.id === activeId);
    if (!nextActive) return;

    setTitle(nextActive.title);
    setDraftFolderId(nextActive.folderId);
    const { document, repaired } = decodeDocument(nextActive.contentJson);
    editor.commands.setContent(document);
    setDirty(repaired);
    setSaveState("saved");
    setSaveMessage(formatSaveMessage(nextActive.updatedAt));
  }, [activeId, editor]);

  useEffect(() => {
    if (!isTauri() || !active || !dirty || !editor) return;

    const timer = window.setTimeout(() => {
      setSaveState("saving");
      setSaveMessage("Encrypting and saving your latest changes...");
      const json = JSON.stringify(editor.getJSON());
      const text = editor.getText();
      const folderChanged = active.folderId !== draftFolderId;

      void notesCommands
        .update(
          active,
          title.trim() || "Untitled note",
          text,
          json,
          draftFolderId,
        )
        .then((saved) => {
          setActiveId(saved.id);
          setNotes((items) =>
            [saved, ...items.filter((item) => item.id !== saved.id)].sort(
              (left, right) => right.updatedAt.localeCompare(left.updatedAt),
            ),
          );
          setDirty(false);
          setSaveState("saved");
          setSaveMessage(formatSaveMessage(saved.updatedAt));
          if (folderChanged) void refreshFolders();
        })
        .catch(() => {
          setSaveState("error");
          setSaveMessage(
            "The last change did not save. Keep the app open and try editing again.",
          );
        });
    }, 700);

    return () => window.clearTimeout(timer);
  }, [active, dirty, draftFolderId, editor, title]);

  const createNote = () => {
    if (!isTauri()) return;

    const folderId =
      selectedFolderId === ALL_NOTES_ID ? INBOX_ID : selectedFolderId;

    setSaveState("saving");
    setSaveMessage("Creating a new encrypted note...");

    void notesCommands
      .create(folderId)
      .then((note) => {
        setNotes((items) => [note, ...items]);
        setActiveId(note.id);
        setDirty(false);
        setSaveState("saved");
        setSaveMessage("New note created locally.");
        void refreshFolders();
      })
      .catch(() => {
        setSaveState("error");
        setSaveMessage("Emor could not create a new note right now.");
      });
  };

  const deleteNote = (note: Note) => {
    if (!isTauri()) return;

    setIsDeletingNoteId(note.id);
    setOpenCardMenuId(undefined);
    setIsHeaderMenuOpen(false);

    void notesCommands
      .archive(note.id)
      .then(() => {
        const remaining = notes
          .filter((item) => item.id !== note.id)
          .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt));
        setNotes(remaining);
        if (activeId === note.id) setActiveId(remaining[0]?.id);
        setSaveState("saved");
        setSaveMessage(`Deleted "${note.title || "Untitled note"}".`);
        void refreshFolders();
      })
      .catch(() => {
        setSaveState("error");
        setSaveMessage("Emor could not delete that note right now.");
      })
      .finally(() => setIsDeletingNoteId(undefined));
  };

  const format = (action: () => boolean | undefined) => {
    const changed = action();
    if (changed) setDirty(true);
  };

  const activeTitle = title.trim() || "Untitled note";

  return (
    <section className="notes-workspace">
      <aside className="notes-list-panel">
        <p className="eyebrow">Knowledge</p>
        <h1>Notes</h1>
        <p className="notes-subtitle">Write markdown notes and keep them organized.</p>

        <div className="notes-actions">
          <label className="notes-search">
            <Search aria-hidden="true" size={15} />
            <input
              aria-label="Search notes"
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search notes"
              value={searchQuery}
            />
          </label>
          <button
            aria-label="Create note"
            className="new-note-button"
            onClick={createNote}
            type="button"
          >
            <FilePlus2 size={17} />
          </button>
        </div>

        <label className="notes-filter-select">
          <span className="sr-only">Filter notes by folder</span>
          <select
            aria-label="Filter notes by folder"
            className="metadata-select"
            onChange={(event) => setSelectedFolderId(event.target.value)}
            value={selectedFolderId}
          >
            <option value={ALL_NOTES_ID}>All notes</option>
            {folders.map((folder) => (
              <option key={folder.id} value={folder.id}>
                {folder.name}
              </option>
            ))}
          </select>
        </label>

        <div className="section-heading notes-stack-heading">
          <span>{selectedFolder?.name ?? "All notes"}</span>
          <span>{formatCount(visibleNotes.length)}</span>
        </div>

        {loadMessage ? (
          <div className="notes-empty is-error">
            <strong>Unable to load notes</strong>
            <p>{loadMessage}</p>
          </div>
        ) : isLoading ? (
          <div className="notes-empty">
            <strong>Loading your workspace</strong>
            <p>Decrypting notes...</p>
          </div>
        ) : visibleNotes.length ? (
          <div className="note-list">
            {visibleNotes.map((note) => {
              const isSelected = activeId === note.id;
              const isMenuOpen = openCardMenuId === note.id;

              return (
                <article
                  className={`note-list-item${isSelected ? " is-selected" : ""}`}
                  key={note.id}
                >
                  <div className="note-list-card-header">
                    <button
                      className="note-list-main"
                      onClick={() => {
                        setOpenCardMenuId(undefined);
                        setActiveId(note.id);
                      }}
                      type="button"
                    >
                      <strong>
                        {isSelected ? activeTitle : note.title || "Untitled note"}
                      </strong>
                      <span>{notePreview(note)}</span>
                      <small>{formatShortTimestamp(note.updatedAt)}</small>
                    </button>

                    <div className="note-actions-shell">
                      <button
                        aria-label={`More actions for ${note.title || "Untitled note"}`}
                        className="note-menu-trigger"
                        onClick={() =>
                          setOpenCardMenuId((current) =>
                            current === note.id ? undefined : note.id,
                          )
                        }
                        type="button"
                      >
                        <MoreVertical size={16} />
                      </button>

                      {isMenuOpen ? (
                        <div className="note-menu-popover" role="menu">
                          <button
                            className="note-menu-item is-danger"
                            disabled={isDeletingNoteId === note.id}
                            onClick={() => deleteNote(note)}
                            type="button"
                          >
                            <Trash2 size={14} />
                            <span>
                              {isDeletingNoteId === note.id
                                ? "Deleting..."
                                : "Delete note"}
                            </span>
                          </button>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="notes-empty">
            <strong>
              {searchQuery.trim()
                ? "No notes match this search"
                : selectedFolder
                  ? `No notes in ${selectedFolder.name} yet`
                  : "No notes yet"}
            </strong>
            <p>
              {searchQuery.trim()
                ? "Try a different title or keyword."
                : "Create a note or choose another folder to continue."}
            </p>
          </div>
        )}
      </aside>

      <main className="note-editor-panel">
        {active ? (
          <div className="note-content-shell">
            <section className="note-overview-card">
              <div className="note-overview-top">
                <p className="note-breadcrumb">
                  Notes / {findFolderName(folders, draftFolderId, active.folderName)}
                </p>

                <div className="note-actions-shell">
                  <button
                    aria-label="More note actions"
                    className="note-menu-trigger"
                    onClick={() => setIsHeaderMenuOpen((current) => !current)}
                    type="button"
                  >
                    <MoreVertical size={18} />
                  </button>

                  {isHeaderMenuOpen ? (
                    <div className="note-menu-popover is-header" role="menu">
                      <button
                        className="note-menu-item is-danger"
                        disabled={isDeletingNoteId === active.id}
                        onClick={() => deleteNote(active)}
                        type="button"
                      >
                        <Trash2 size={14} />
                        <span>
                          {isDeletingNoteId === active.id
                            ? "Deleting..."
                            : "Delete note"}
                        </span>
                      </button>
                    </div>
                  ) : null}
                </div>
              </div>

              <input
                aria-label="Note title"
                className="note-title"
                onChange={(event) => {
                  setTitle(event.target.value);
                  setDirty(true);
                }}
                value={title}
              />

              <dl className="note-meta-list">
                <div className="note-meta-row">
                  <dt>Created</dt>
                  <dd>{formatFullTimestamp(active.createdAt)}</dd>
                </div>
                <div className="note-meta-row">
                  <dt>Last modified</dt>
                  <dd>{formatFullTimestamp(active.updatedAt)}</dd>
                </div>
                <div className="note-meta-row">
                  <dt>Folder</dt>
                  <dd>
                    <label className="note-inline-folder-select">
                      <select
                        aria-label="Assign note to folder"
                        className="metadata-select"
                        onChange={(event) => {
                          setDraftFolderId(event.target.value);
                          setDirty(true);
                        }}
                        value={draftFolderId}
                      >
                        {folders.map((folder) => (
                          <option key={folder.id} value={folder.id}>
                            {folder.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  </dd>
                </div>
                <div className="note-meta-row">
                  <dt>Label</dt>
                  <dd>
                    <span
                      className={`folder-pill ${findFolderColor(
                        folders,
                        draftFolderId,
                        active.folderColor,
                      )}`}
                    >
                      <span aria-hidden="true" className="folder-pill-dot" />
                      {findFolderName(folders, draftFolderId, active.folderName)}
                    </span>
                  </dd>
                </div>
              </dl>
            </section>

            <div className="note-status-row">
              <p
                aria-live="polite"
                className={`note-save-indicator is-${saveState}`}
                role="status"
              >
                {saveState === "error" ? (
                  <AlertCircle aria-hidden="true" size={14} />
                ) : (
                  <CheckCircle2 aria-hidden="true" size={14} />
                )}
                <span>{dirty ? "Waiting to save your changes..." : saveMessage}</span>
              </p>
            </div>

            <div aria-label="Note formatting" className="editor-toolbar">
              <select
                aria-label="Text style"
                className="toolbar-select"
                defaultValue="paragraph"
                onChange={(event) =>
                  format(() =>
                    event.target.value === "heading"
                      ? editor?.chain().focus().toggleHeading({ level: 1 }).run()
                      : editor?.chain().focus().setParagraph().run(),
                  )
                }
                title="Choose paragraph or heading style"
              >
                <option value="paragraph">Text</option>
                <option value="heading">Heading 1</option>
              </select>

              <select
                aria-label="List style"
                className="toolbar-select"
                defaultValue="none"
                onChange={(event) =>
                  format(() => {
                    if (event.target.value === "bullet") {
                      return editor?.chain().focus().toggleBulletList().run();
                    }
                    if (event.target.value === "ordered") {
                      return editor?.chain().focus().toggleOrderedList().run();
                    }
                    return editor?.chain().focus().clearNodes().run();
                  })
                }
                title="Choose a list style"
              >
                <option value="none">List</option>
                <option value="bullet">Bulleted</option>
                <option value="ordered">Numbered</option>
              </select>

              <span aria-hidden="true" className="toolbar-divider" />

              <button
                aria-label="Bold"
                onClick={() =>
                  format(() => editor?.chain().focus().toggleBold().run())
                }
                title="Bold"
                type="button"
              >
                <Bold size={15} />
              </button>
              <button
                aria-label="Italic"
                onClick={() =>
                  format(() => editor?.chain().focus().toggleItalic().run())
                }
                title="Italic"
                type="button"
              >
                <Italic size={15} />
              </button>
              <button
                aria-label="Strikethrough"
                onClick={() =>
                  format(() => editor?.chain().focus().toggleStrike().run())
                }
                title="Strikethrough"
                type="button"
              >
                <Strikethrough size={15} />
              </button>
            </div>

            <EditorContent editor={editor} />
          </div>
        ) : (
          <div className="editor-empty">
            <FilePlus2 aria-hidden="true" size={28} />
            <h2>Start a private note</h2>
            <p>
              {selectedFolder
                ? `Create the first note inside ${selectedFolder.name}.`
                : "Select or create a note to begin."}
            </p>
            <button
              className="secondary-action"
              onClick={createNote}
              type="button"
            >
              Create note
            </button>
          </div>
        )}
      </main>
    </section>
  );
}

function decodeDocument(raw: string): { document: object; repaired: boolean } {
  try {
    let value: unknown = raw;
    let repaired = false;

    for (let depth = 0; depth < 4; depth += 1) {
      if (typeof value === "string") {
        const trimmed = value.trim();
        if (!trimmed.startsWith("{") && !trimmed.startsWith("[")) break;
        value = JSON.parse(trimmed);
        repaired = true;
        continue;
      }

      if (typeof value !== "object" || value === null) break;

      const nested = extractNestedDocument(value);
      if (nested) {
        value = nested;
        repaired = true;
        continue;
      }

      return { document: value as object, repaired };
    }
  } catch {
    /* fall through to a safe empty document */
  }

  return {
    document: EMPTY_DOCUMENT,
    repaired: true,
  };
}

function extractNestedDocument(value: unknown): string | null {
  if (typeof value !== "object" || value === null) return null;

  const document = value as {
    content?: Array<{
      content?: Array<{
        text?: string;
      }>;
    }>;
  };

  const nested = document.content?.[0]?.content?.[0]?.text?.trim();
  return nested && nested.startsWith("{") ? nested : null;
}

function notePreview(note: Note) {
  const preview = note.contentText.trim();
  if (!preview) return "Ready for your first thought";
  return preview.length > 72 ? `${preview.slice(0, 72).trimEnd()}...` : preview;
}

function formatSaveMessage(updatedAt: string) {
  return `Saved locally ${formatShortTimestamp(updatedAt)}`;
}

function formatShortTimestamp(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatFullTimestamp(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatCount(count: number) {
  return `${count} ${count === 1 ? "note" : "notes"}`;
}

function findFolderColor(
  folders: Folder[],
  folderId: string,
  fallbackColor: string,
) {
  return folders.find((folder) => folder.id === folderId)?.color ?? fallbackColor;
}

function findFolderName(
  folders: Folder[],
  folderId: string,
  fallbackName: string,
) {
  return folders.find((folder) => folder.id === folderId)?.name ?? fallbackName;
}
