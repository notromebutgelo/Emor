import { getCurrentWindow } from "@tauri-apps/api/window";
import { Maximize2, Minus, X } from "lucide-react";

export function WindowControls() {
  return (
    <div className="window-controls" aria-label="Window controls">
      <button
        aria-label="Minimize window"
        className="window-control"
        onClick={() => void getCurrentWindow().minimize()}
        type="button"
      >
        <Minus size={15} />
      </button>
      <button
        aria-label="Maximize window"
        className="window-control"
        onClick={() => void getCurrentWindow().toggleMaximize()}
        type="button"
      >
        <Maximize2 size={13} />
      </button>
      <button
        aria-label="Close window"
        className="window-control close-control"
        onClick={() => void getCurrentWindow().close()}
        type="button"
      >
        <X size={15} />
      </button>
    </div>
  );
}
