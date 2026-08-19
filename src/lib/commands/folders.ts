import { invoke } from "@tauri-apps/api/core";

export type Folder = {
  id: string;
  name: string;
  color: string;
  noteCount: number;
  archivedAt?: string | null;
  version: number;
};

export type ArchiveFolderResult = {
  movedNoteCount: number;
};

export const foldersCommands = {
  list: () => invoke<Folder[]>("list_folders"),
  listArchived: () => invoke<Folder[]>("list_archived_folders"),
  create: (name: string, color: string) =>
    invoke<Folder>("create_folder", { name, color }),
  update: (id: string, name: string, color: string) =>
    invoke<Folder>("update_folder", { id, name, color }),
  archive: (id: string) =>
    invoke<ArchiveFolderResult>("archive_folder", { id }),
  restore: (id: string) =>
    invoke<Folder>("restore_archived_folder", { id }),
};
