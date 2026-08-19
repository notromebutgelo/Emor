import { invoke } from "@tauri-apps/api/core";

export type Note = {
  id: string;
  title: string;
  contentJson: string;
  contentText: string;
  createdAt: string;
  updatedAt: string;
  folderId: string;
  folderName: string;
  folderColor: string;
  version: number;
};

export const notesCommands = {
  create: (folderId?: string) => invoke<Note>("create_note", { folderId }),
  list: (folderId?: string | null) =>
    invoke<Note[]>("list_notes", { folderId: folderId ?? null }),
  update: (
    note: Note,
    title: string,
    contentText: string,
    contentJson: string,
    folderId?: string,
  ) =>
    invoke<Note>("update_note", {
      id: note.id,
      title,
      contentJson,
      contentText,
      folderId,
      expectedVersion: note.version,
    }),
  archive: (id: string) => invoke<void>("archive_note", { id }),
};
