import {
  CalendarDays,
  CheckSquare,
  FileText,
  LayoutDashboard,
  Settings,
} from "lucide-react";
import { NavLink, Outlet } from "react-router-dom";
import { WindowControls } from "./WindowControls";

const navigation = [
  { label: "Dashboard", to: "/", icon: LayoutDashboard, end: true },
  { label: "Notes", to: "/notes", icon: FileText },
  { label: "Tasks", to: "/tasks", icon: CheckSquare },
  { label: "Calendar", to: "/calendar", icon: CalendarDays },
];

export function AppShell() {
  return (
    <div className="app-frame">
      <header className="title-bar" data-tauri-drag-region>
        <span className="wordmark" data-tauri-drag-region>
          EMOR
        </span>
        <span className="title-bar-status" data-tauri-drag-region>
          Private life OS
        </span>
        <WindowControls />
      </header>
      <div className="app-body">
        <aside className="sidebar" aria-label="Primary navigation">
          <nav>
            <p className="sidebar-label">Workspace</p>
            <ul className="navigation-list">
              {navigation.map(({ icon: Icon, ...item }) => (
                <li key={item.to}>
                  <NavLink
                    className={({ isActive }) =>
                      `navigation-link${isActive ? " is-active" : ""}`
                    }
                    end={item.end}
                    to={item.to}
                  >
                    <Icon aria-hidden="true" size={16} strokeWidth={1.8} />
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
          <div className="sidebar-footer">
            <NavLink
              className={({ isActive }) =>
                `navigation-link${isActive ? " is-active" : ""}`
              }
              to="/settings"
            >
              <Settings aria-hidden="true" size={16} strokeWidth={1.8} />
              Settings
            </NavLink>
            <p className="privacy-status">
              <span aria-hidden="true">●</span> Local-only workspace
            </p>
          </div>
        </aside>
        <main className="page-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
