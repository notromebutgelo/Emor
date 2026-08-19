import { invoke } from "@tauri-apps/api/core";

export type SessionStatus = {
  initialized: boolean;
  unlocked: boolean;
  recoveryRequired: boolean;
};

type SetupResult = {
  recoveryKey: string;
  session: SessionStatus;
};

export const sessionCommands = {
  status: () => invoke<SessionStatus>("session_status"),
  setup: (password: string, confirmation: string) =>
    invoke<SetupResult>("setup_master_password", { password, confirmation }),
  unlock: (password: string) =>
    invoke<SessionStatus>("unlock_with_master_password", { password }),
  unlockWithRecoveryKey: (recoveryKey: string) =>
    invoke<SessionStatus>("unlock_with_recovery_key", { recoveryKey }),
  rotateAfterRecovery: (password: string, confirmation: string) =>
    invoke<SetupResult>("rotate_master_password_after_recovery", {
      password,
      confirmation,
    }),
  lock: () => invoke<SessionStatus>("lock_session"),
};
