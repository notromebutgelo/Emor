import type { PropsWithChildren } from "react";
import { useEffect, useState } from "react";
import { isTauri } from "@tauri-apps/api/core";
import { KeyRound, LockKeyhole, ShieldCheck } from "lucide-react";
import {
  sessionCommands,
  type SessionStatus,
} from "../../lib/commands/session";

type View =
  | "loading"
  | "setup"
  | "unlock"
  | "recovery-key"
  | "recovery-unlock"
  | "recovery-reset"
  | "workspace";

type RecoveryNotice = {
  detail: string;
  title: string;
  key: string;
};

const browserPreviewStatus: SessionStatus = {
  initialized: true,
  unlocked: true,
  recoveryRequired: false,
};
const IDLE_LOCK_MINUTES = 30;
const IDLE_LOCK_MS = IDLE_LOCK_MINUTES * 60 * 1000;

export function SessionGate({ children }: PropsWithChildren) {
  const [view, setView] = useState<View>("loading");
  const [error, setError] = useState<string>();
  const [recoveryNotice, setRecoveryNotice] = useState<RecoveryNotice>();

  useEffect(() => {
    if (!isTauri()) {
      setView(browserPreviewStatus.unlocked ? "workspace" : "unlock");
      return;
    }

    void sessionCommands
      .status()
      .then((status) => setView(resolveView(status)))
      .catch(() => {
        setError("Emor could not start its secure workspace.");
        setView("unlock");
      });
  }, []);

  useEffect(() => {
    if (!isTauri() || view !== "workspace") return;

    let timeout = window.setTimeout(lockForInactivity, IDLE_LOCK_MS);

    function resetTimer() {
      window.clearTimeout(timeout);
      timeout = window.setTimeout(lockForInactivity, IDLE_LOCK_MS);
    }

    function lockForInactivity() {
      void sessionCommands
        .lock()
        .then(() => {
          setError(
            `Emor locked after ${IDLE_LOCK_MINUTES} minutes of inactivity.`,
          );
          setView("unlock");
        })
        .catch(() => {
          setError("Emor could not lock cleanly. Please unlock it again.");
          setView("unlock");
        });
    }

    const events: Array<keyof WindowEventMap> = [
      "keydown",
      "mousedown",
      "pointerdown",
      "touchstart",
      "wheel",
    ];

    for (const eventName of events) {
      window.addEventListener(eventName, resetTimer, { passive: true });
    }

    return () => {
      window.clearTimeout(timeout);
      for (const eventName of events) {
        window.removeEventListener(eventName, resetTimer);
      }
    };
  }, [view]);

  if (view === "workspace") return <>{children}</>;
  if (view === "loading") {
    return (
      <SessionScreen
        detail="Preparing your private workspace..."
        title="Opening Emor"
      />
    );
  }
  if (view === "recovery-key" && recoveryNotice) {
    return (
      <RecoveryKeyScreen
        detail={recoveryNotice.detail}
        recoveryKey={recoveryNotice.key}
        title={recoveryNotice.title}
        onContinue={() => {
          setError(undefined);
          setView("workspace");
        }}
      />
    );
  }
  if (view === "recovery-unlock") {
    return (
      <RecoveryUnlockScreen
        error={error}
        onBack={() => {
          setError(undefined);
          setView("unlock");
        }}
        onSubmit={async (recoveryKey) => {
          setError(undefined);
          const status = await sessionCommands.unlockWithRecoveryKey(recoveryKey);
          setView(resolveView(status));
        }}
      />
    );
  }
  if (view === "recovery-reset") {
    return (
      <CredentialsScreen
        error={error}
        isSetup
        submitLabel="Seal workspace with new master password"
        title="Set a new master password"
        detail="Recovery access is open. Create a new master password before entering your workspace."
        onSubmit={async (password, confirmation) => {
          setError(undefined);
          const result = await sessionCommands.rotateAfterRecovery(
            password,
            confirmation,
          );
          setRecoveryNotice({
            title: "Your new recovery key",
            detail:
              "Your old recovery key has been replaced. Save this new one-time recovery key before you continue.",
            key: result.recoveryKey,
          });
          setView("recovery-key");
        }}
      />
    );
  }

  return (
    <CredentialsScreen
      error={error}
      isSetup={view === "setup"}
      title={view === "setup" ? "Create your private workspace" : "Unlock Emor"}
      detail={
        view === "setup"
          ? "Your data is encrypted on this device. Choose a master password with at least 14 characters."
          : "Enter your master password to open your encrypted workspace."
      }
      submitLabel={
        view === "setup" ? "Create encrypted workspace" : "Unlock workspace"
      }
      onRecovery={() => {
        setError(undefined);
        setView("recovery-unlock");
      }}
      onSubmit={async (password, confirmation) => {
        setError(undefined);
        if (view === "setup") {
          const result = await sessionCommands.setup(password, confirmation);
          setRecoveryNotice({
            title: "Your recovery key",
            detail:
              "Keep this key somewhere safe. It can unlock Emor if you lose your master password, but Emor cannot show it again.",
            key: result.recoveryKey,
          });
          setView("recovery-key");
          return;
        }

        const status = await sessionCommands.unlock(password);
        setView(resolveView(status));
      }}
    />
  );
}

function resolveView(status: SessionStatus): View {
  if (status.recoveryRequired) return "recovery-reset";
  if (status.unlocked) return "workspace";
  if (!status.initialized) return "setup";
  return "unlock";
}

function SessionScreen({ title, detail }: { title: string; detail: string }) {
  return (
    <main className="session-page">
      <section className="session-card" aria-live="polite">
        <ShieldCheck aria-hidden="true" className="session-icon" size={28} />
        <p className="eyebrow">Private life OS</p>
        <h1>{title}</h1>
        <p className="session-detail">{detail}</p>
      </section>
    </main>
  );
}

function CredentialsScreen({
  isSetup,
  title,
  detail,
  submitLabel,
  error,
  onRecovery,
  onSubmit,
}: {
  isSetup: boolean;
  title: string;
  detail: string;
  submitLabel: string;
  error?: string;
  onRecovery?: () => void;
  onSubmit: (password: string, confirmation: string) => Promise<void>;
}) {
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <main className="session-page">
      <form
        className="session-card"
        onSubmit={(event) => {
          event.preventDefault();
          setIsSubmitting(true);
          void onSubmit(password, confirmation).finally(() =>
            setIsSubmitting(false),
          );
        }}
      >
        <LockKeyhole aria-hidden="true" className="session-icon" size={28} />
        <p className="eyebrow">Private life OS</p>
        <h1>{title}</h1>
        <p className="session-detail">{detail}</p>

        <label className="session-label" htmlFor="master-password">
          Master password
        </label>
        <input
          autoComplete={isSetup ? "new-password" : "current-password"}
          className="session-input"
          id="master-password"
          minLength={14}
          onChange={(event) => setPassword(event.target.value)}
          required
          type="password"
          value={password}
        />

        {isSetup ? (
          <>
            <label
              className="session-label"
              htmlFor="master-password-confirmation"
            >
              Confirm master password
            </label>
            <input
              autoComplete="new-password"
              className="session-input"
              id="master-password-confirmation"
              minLength={14}
              onChange={(event) => setConfirmation(event.target.value)}
              required
              type="password"
              value={confirmation}
            />
          </>
        ) : null}

        {error ? (
          <p className="session-error" role="alert">
            {error}
          </p>
        ) : null}

        <div className="session-actions">
          <button
            className="session-submit"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Please wait..." : submitLabel}
          </button>

          {!isSetup && onRecovery ? (
            <button
              className="session-secondary"
              disabled={isSubmitting}
              onClick={onRecovery}
              type="button"
            >
              Use recovery key instead
            </button>
          ) : null}
        </div>
      </form>
    </main>
  );
}

function RecoveryUnlockScreen({
  error,
  onBack,
  onSubmit,
}: {
  error?: string;
  onBack: () => void;
  onSubmit: (recoveryKey: string) => Promise<void>;
}) {
  const [recoveryKey, setRecoveryKey] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  return (
    <main className="session-page">
      <form
        className="session-card"
        onSubmit={(event) => {
          event.preventDefault();
          setIsSubmitting(true);
          void onSubmit(recoveryKey).finally(() => setIsSubmitting(false));
        }}
      >
        <KeyRound aria-hidden="true" className="session-icon" size={28} />
        <p className="eyebrow">Recovery access</p>
        <h1>Unlock with recovery key</h1>
        <p className="session-detail">
          Enter your saved recovery key to reopen Emor. You will set a new
          master password before entering the workspace.
        </p>
        <label className="session-label" htmlFor="recovery-key">
          Recovery key
        </label>
        <textarea
          autoCapitalize="characters"
          className="session-input session-textarea"
          id="recovery-key"
          onChange={(event) => setRecoveryKey(event.target.value)}
          placeholder="ABCD1234-EFGH5678-IJKL9012-MNOP3456-QRST7890-UVWX1234-YZAB5678-CDEF9012"
          required
          value={recoveryKey}
        />
        {error ? (
          <p className="session-error" role="alert">
            {error}
          </p>
        ) : null}
        <div className="session-actions">
          <button
            className="session-submit"
            disabled={isSubmitting}
            type="submit"
          >
            {isSubmitting ? "Please wait..." : "Continue with recovery"}
          </button>
          <button
            className="session-secondary"
            disabled={isSubmitting}
            onClick={onBack}
            type="button"
          >
            Back to unlock
          </button>
        </div>
      </form>
    </main>
  );
}

function RecoveryKeyScreen({
  title,
  detail,
  recoveryKey,
  onContinue,
}: {
  title: string;
  detail: string;
  recoveryKey: string;
  onContinue: () => void;
}) {
  return (
    <main className="session-page">
      <section className="session-card">
        <KeyRound aria-hidden="true" className="session-icon" size={28} />
        <p className="eyebrow">Save this once</p>
        <h1>{title}</h1>
        <p className="session-detail">{detail}</p>
        <code className="recovery-key">{recoveryKey}</code>
        <p className="session-note">
          Emor will not display this recovery key again after you continue.
        </p>
        <button className="session-submit" onClick={onContinue} type="button">
          I have saved my recovery key
        </button>
      </section>
    </main>
  );
}
