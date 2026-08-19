import { useEffect, useMemo, useState, type FormEvent } from "react";
import { isTauri } from "@tauri-apps/api/core";
import {
  Archive,
  ArrowUp,
  Check,
  LayoutGrid,
  List,
  MoreVertical,
  Palette,
  PencilLine,
  Plus,
  RotateCcw,
  X,
} from "lucide-react";
import { foldersCommands, type Folder } from "../../lib/commands/folders";

const INBOX_ID = "00000000-0000-7000-8000-000000000001";
const FOLDER_COLORS = [
  "blue",
  "orange",
  "green",
  "purple",
  "rose",
  "gold",
  "charcoal",
] as const;

type FolderDraft = {
  name: string;
  color: string;
};

type ViewMode = "grid" | "list";
type SortKey = "name" | "items";

export function FoldersPage() {
  const [folders, setFolders] = useState<Folder[]>([]);
  const [archivedFolders, setArchivedFolders] = useState<Folder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [statusMessage, setStatusMessage] = useState(
    "Keep credentials and notes grouped in color-coded folders.",
  );
  const [errorMessage, setErrorMessage] = useState("");
  const [composer, setComposer] = useState<FolderDraft>({
    name: "",
    color: "blue",
  });
  const [isComposerOpen, setIsComposerOpen] = useState(false);
  const [openMenuId, setOpenMenuId] = useState<string>();
  const [editingId, setEditingId] = useState<string>();
  const [drafts, setDrafts] = useState<Record<string, FolderDraft>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [busyFolderId, setBusyFolderId] = useState<string>();
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [sortKey, setSortKey] = useState<SortKey>("name");

  const loadFolders = async () => {
    const [activeFolders, archived] = await Promise.all([
      foldersCommands.list(),
      foldersCommands.listArchived(),
    ]);

    setFolders(activeFolders);
    setArchivedFolders(archived);
  };

  useEffect(() => {
    if (!isTauri()) {
      setIsLoading(false);
      setStatusMessage("Folders are available in the desktop app build.");
      return;
    }

    let cancelled = false;

    const initialize = async () => {
      setIsLoading(true);
      setErrorMessage("");

      try {
        await loadFolders();
      } catch (error) {
        if (!cancelled) {
          setErrorMessage(getErrorMessage(error, "Emor could not load your folders."));
        }
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void initialize();

    return () => {
      cancelled = true;
    };
  }, []);

  const sortedFolders = useMemo(() => {
    const items = [...folders];

    items.sort((left, right) => {
      if (sortKey === "items") {
        if (right.noteCount !== left.noteCount) return right.noteCount - left.noteCount;
      }

      return left.name.localeCompare(right.name);
    });

    return items;
  }, [folders, sortKey]);

  const startEditing = (folder: Folder) => {
    setDrafts((current) => ({
      ...current,
      [folder.id]: {
        name: folder.name,
        color: folder.color,
      },
    }));
    setEditingId(folder.id);
    setOpenMenuId(undefined);
    setErrorMessage("");
  };

  const stopEditing = () => {
    setEditingId(undefined);
    setErrorMessage("");
  };

  const handleCreateFolder = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isTauri()) return;

    const name = composer.name.trim();
    if (!name) {
      setErrorMessage("Give the folder a name first.");
      return;
    }

    setIsSubmitting(true);
    setErrorMessage("");

    try {
      await foldersCommands.create(name, composer.color);
      await loadFolders();
      setComposer((current) => ({ ...current, name: "" }));
      setIsComposerOpen(false);
      setStatusMessage(`Created "${name}".`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Emor could not create that folder."));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSaveFolder = async (folderId: string) => {
    if (!isTauri()) return;

    const draft = drafts[folderId];
    const name = draft?.name.trim();

    if (!name) {
      setErrorMessage("Folder names cannot be empty.");
      return;
    }

    setBusyFolderId(folderId);
    setErrorMessage("");

    try {
      await foldersCommands.update(folderId, name, draft.color);
      await loadFolders();
      setEditingId(undefined);
      setStatusMessage(`Updated "${name}".`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Emor could not update that folder."));
    } finally {
      setBusyFolderId(undefined);
    }
  };

  const handleArchiveFolder = async (folder: Folder) => {
    if (!isTauri()) return;

    setBusyFolderId(folder.id);
    setOpenMenuId(undefined);
    setErrorMessage("");

    try {
      const result = await foldersCommands.archive(folder.id);
      await loadFolders();
      setStatusMessage(
        result.movedNoteCount
          ? `Archived "${folder.name}" and moved ${formatItems(result.movedNoteCount)} to Inbox.`
          : `Archived "${folder.name}".`,
      );
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Emor could not archive that folder."));
    } finally {
      setBusyFolderId(undefined);
    }
  };

  const handleRestoreFolder = async (folder: Folder) => {
    if (!isTauri()) return;

    setBusyFolderId(folder.id);
    setErrorMessage("");

    try {
      await foldersCommands.restore(folder.id);
      await loadFolders();
      setStatusMessage(`Restored "${folder.name}".`);
    } catch (error) {
      setErrorMessage(getErrorMessage(error, "Emor could not restore that folder."));
    } finally {
      setBusyFolderId(undefined);
    }
  };

  return (
    <section className="folders-page">
      <header className="folders-page-header">
        <div className="folders-page-title-block">
          <div className="folders-heading-row">
            <h1>Folders</h1>
            <span className="folders-count">· {folders.length} folders</span>
          </div>

          <div className="folders-type-tabs" aria-label="Folder content categories">
            <button className="folders-type-tab is-active" type="button">
              Folders
            </button>
            <button
              aria-disabled="true"
              className="folders-type-tab"
              disabled
              type="button"
            >
              Passwords
            </button>
            <button
              aria-disabled="true"
              className="folders-type-tab"
              disabled
              type="button"
            >
              Notes
            </button>
          </div>

          <p className="folders-page-copy">
            Keep credentials and notes grouped in color-coded folders.
          </p>
        </div>

        <div className="folders-toolbar" aria-label="Folder toolbar">
          <label className="folders-sort-pill">
            <span>{sortKey === "name" ? "Name" : "Items"}</span>
            <ArrowUp aria-hidden="true" size={14} />
            <select
              aria-label="Sort folders"
              onChange={(event) => setSortKey(event.target.value as SortKey)}
              value={sortKey}
            >
              <option value="name">Name</option>
              <option value="items">Items</option>
            </select>
          </label>

          <div className="folders-view-toggle" role="group" aria-label="Choose folder view">
            <button
              aria-label="Grid view"
              className={`folders-view-button${viewMode === "grid" ? " is-active" : ""}`}
              onClick={() => setViewMode("grid")}
              type="button"
            >
              <LayoutGrid size={15} />
            </button>
            <button
              aria-label="List view"
              className={`folders-view-button${viewMode === "list" ? " is-active" : ""}`}
              onClick={() => setViewMode("list")}
              type="button"
            >
              <List size={15} />
            </button>
          </div>

          <button
            aria-label="Create folder"
            className="folders-add-button"
            onClick={() => {
              setIsComposerOpen((current) => !current);
              setErrorMessage("");
            }}
            type="button"
          >
            <Plus size={18} />
          </button>
        </div>
      </header>

      {isComposerOpen ? (
        <form className="folders-composer-drawer" onSubmit={handleCreateFolder}>
          <div className="folders-composer-drawer-top">
            <div>
              <p className="section-heading">
                <span>New folder</span>
              </p>
              <p className="folders-inline-copy">
                Add a new color-coded folder to organize your private workspace.
              </p>
            </div>

            <button
              aria-label="Close folder composer"
              className="folders-dismiss-button"
              onClick={() => setIsComposerOpen(false)}
              type="button"
            >
              <X size={15} />
            </button>
          </div>

          <div className="folders-composer-fields">
            <input
              className="folder-name-input"
              onChange={(event) =>
                setComposer((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="Folder name"
              value={composer.name}
            />

            <div className="folder-color-row">
              {FOLDER_COLORS.map((color) => (
                <button
                  aria-label={`Use ${color} as the folder color`}
                  className={`folder-color-swatch ${color}${
                    composer.color === color ? " is-active" : ""
                  }`}
                  key={color}
                  onClick={() =>
                    setComposer((current) => ({
                      ...current,
                      color,
                    }))
                  }
                  type="button"
                />
              ))}
            </div>
          </div>

          <div className="folders-composer-actions">
            <button className="primary-action" disabled={isSubmitting} type="submit">
              <Plus size={15} />
              <span>{isSubmitting ? "Creating..." : "Create folder"}</span>
            </button>
          </div>
        </form>
      ) : null}

      {errorMessage ? (
        <p className="notes-empty is-error folder-action-error">{errorMessage}</p>
      ) : (
        <p className="folders-status-copy">{statusMessage}</p>
      )}

      {isLoading ? (
        <div className="notes-empty">
          <strong>Loading folders</strong>
          <p>Preparing your note structure...</p>
        </div>
      ) : sortedFolders.length ? (
        <div className={`folders-grid${viewMode === "list" ? " is-list" : ""}`}>
          {sortedFolders.map((folder) => {
            const isReserved = folder.id === INBOX_ID;
            const isMenuOpen = openMenuId === folder.id;
            const isEditing = editingId === folder.id;
            const isBusy = busyFolderId === folder.id;
            const draft = drafts[folder.id] ?? {
              name: folder.name,
              color: folder.color,
            };

            return (
              <article
                className={`folder-card${viewMode === "list" ? " is-list" : ""}${
                  isEditing ? " is-editing" : ""
                }`}
                key={folder.id}
              >
                <div className="folder-card-shell">
                  <div className="folder-card-heading">
                    <span className={`folder-card-swatch ${folder.color}`} />
                    <div className="folder-card-text">
                      <strong>{folder.name}</strong>
                      <small>
                        {isReserved
                          ? "Default folder"
                          : formatItems(folder.noteCount)}
                      </small>
                    </div>
                  </div>

                  <div className="folder-card-trailing">
                    {isReserved ? (
                      <span className="folder-card-badge">Default</span>
                    ) : (
                      <div className="note-actions-shell">
                        <button
                          aria-label={`More actions for ${folder.name}`}
                          className="note-menu-trigger"
                          onClick={() =>
                            setOpenMenuId((current) =>
                              current === folder.id ? undefined : folder.id,
                            )
                          }
                          type="button"
                        >
                          <MoreVertical size={15} />
                        </button>

                        {isMenuOpen ? (
                          <div className="note-menu-popover folder-action-popover" role="menu">
                            <button
                              className="note-menu-item"
                              onClick={() => startEditing(folder)}
                              type="button"
                            >
                              <PencilLine size={14} />
                              <span>Rename</span>
                            </button>
                            <button
                              className="note-menu-item"
                              onClick={() => startEditing(folder)}
                              type="button"
                            >
                              <Palette size={14} />
                              <span>Change color</span>
                            </button>
                            <button
                              className="note-menu-item is-danger"
                              disabled={isBusy}
                              onClick={() => handleArchiveFolder(folder)}
                              type="button"
                            >
                              <Archive size={14} />
                              <span>{isBusy ? "Archiving..." : "Archive folder"}</span>
                            </button>
                          </div>
                        ) : null}
                      </div>
                    )}
                  </div>
                </div>

                {isEditing ? (
                  <div className="folder-edit-form">
                    <input
                      className="folder-name-input"
                      onChange={(event) =>
                        setDrafts((current) => ({
                          ...current,
                          [folder.id]: {
                            ...draft,
                            name: event.target.value,
                          },
                        }))
                      }
                      value={draft.name}
                    />

                    <div className="folder-color-row is-compact">
                      {FOLDER_COLORS.map((color) => (
                        <button
                          aria-label={`Use ${color} as the folder color`}
                          className={`folder-color-swatch ${color}${
                            draft.color === color ? " is-active" : ""
                          }`}
                          key={color}
                          onClick={() =>
                            setDrafts((current) => ({
                              ...current,
                              [folder.id]: {
                                ...draft,
                                color,
                              },
                            }))
                          }
                          type="button"
                        />
                      ))}
                    </div>

                    <div className="folder-edit-actions">
                      <button
                        className="primary-action is-compact"
                        disabled={isBusy}
                        onClick={() => handleSaveFolder(folder.id)}
                        type="button"
                      >
                        <Check size={14} />
                        <span>{isBusy ? "Saving..." : "Save"}</span>
                      </button>
                      <button
                        className="ghost-action is-compact"
                        onClick={stopEditing}
                        type="button"
                      >
                        <X size={14} />
                        <span>Cancel</span>
                      </button>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
        </div>
      ) : (
        <div className="notes-empty">
          <strong>No folders yet</strong>
          <p>Create your first folder to separate projects and areas cleanly.</p>
        </div>
      )}

      <section className="folders-archive-section">
        <div className="section-heading">
          <span>Archive history</span>
          <span>{archivedFolders.length}</span>
        </div>

        {archivedFolders.length ? (
          <div className="archived-folder-list">
            {archivedFolders.map((folder) => {
              const isBusy = busyFolderId === folder.id;

              return (
                <article className="archived-folder-item" key={folder.id}>
                  <div className="archived-folder-top">
                    <div className="folder-card-heading">
                      <span className={`folder-card-swatch ${folder.color}`} />
                      <div className="folder-card-text">
                        <strong>{folder.name}</strong>
                        <small>{formatItems(folder.noteCount)}</small>
                      </div>
                    </div>

                    <button
                      className="archived-folder-action"
                      disabled={isBusy}
                      onClick={() => handleRestoreFolder(folder)}
                      type="button"
                    >
                      <RotateCcw size={13} />
                      <span>{isBusy ? "Restoring..." : "Restore"}</span>
                    </button>
                  </div>
                  <small>
                    Archived{" "}
                    {folder.archivedAt ? formatTimestamp(folder.archivedAt) : "recently"}
                  </small>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="notes-empty">
            <strong>No archived folders</strong>
            <p>Your archived history will appear here when you need it.</p>
          </div>
        )}
      </section>
    </section>
  );
}

function formatItems(count: number) {
  return `${count} ${count === 1 ? "item" : "items"}`;
}

function formatTimestamp(value: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(new Date(value));
}

function getErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "string" && error.trim()) return error;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string" &&
    error.message.trim()
  ) {
    return error.message;
  }

  return fallback;
}
