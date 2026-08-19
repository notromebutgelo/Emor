# EMOR — Complete Visual Design Specification

## 1. Design vision

EMOR is a private, local-first Personal Life OS designed as a quiet digital command center. Its interface combines modern productivity software, minimalist desktop applications, and subtle retro-computing aesthetics.

The design should feel:

- Private and personal
- Calm rather than overly colorful
- Compact but not crowded
- Technical without feeling intimidating
- Organized and dependable
- Comfortable during long periods of daily use

The application should feel like a private desk—not a social network, corporate dashboard, or overwhelming productivity machine.

---

## 2. Typography

### Primary interface font: Geist Mono

Use **Geist Mono** to give EMOR its recognizable technical personality.

Apply it to:

- Page and section titles
- Navigation labels
- Card titles and statistics
- Task and note titles
- Table headings
- Buttons
- Dates and amounts
- Search shortcut labels

| Purpose | Weight | Size |
|---|---:|---:|
| Page title | 600–700 | 18–20 px |
| Section title | 600 | 14–16 px |
| Navigation | 500–600 | 13–14 px |
| Card title | 600 | 13–14 px |
| Button | 600 | 12–14 px |
| Table heading | 600 | 10–11 px |
| Large statistic | 600–700 | 22–28 px |

### Secondary font: Inter

Use **Inter** for longer and quieter supporting text:

- Descriptions and helper text
- Note content
- Form instructions
- Empty-state messages
- Metadata and validation messages

Recommended weights are 400 for normal text, 500 for emphasized descriptions, and 500–600 for labels.

### Code font: JetBrains Mono

Use **JetBrains Mono** in code blocks and technical fields such as API keys, SSH details, and database information.

```css
:root {
  --font-display: "Geist Mono", monospace;
  --font-body: "Inter", system-ui, sans-serif;
  --font-code: "JetBrains Mono", monospace;
}
```

Typography rules:

- Use slightly tight letter spacing for headings.
- Use increased letter spacing for small uppercase section labels.
- Keep body line height around `1.5–1.65`.
- Avoid excessive bold text.
- Use muted colors to establish hierarchy.
- Avoid more than three font weights on one screen.

---

## 3. Color system

EMOR primarily uses warm white, soft gray, charcoal, and desaturated blue. Color should communicate meaning instead of decorating every element.

```css
:root {
  --background: #fbfbfa;
  --surface: #ffffff;
  --surface-muted: #f3f5f5;
  --surface-hover: #edf1f2;
  --surface-selected: #dfe7eb;

  --text-primary: #25292b;
  --text-secondary: #6f7679;
  --text-muted: #9ba1a4;
  --text-disabled: #bcc1c3;

  --border-subtle: #eceeef;
  --border-default: #e1e5e6;
  --border-strong: #c8ced0;

  --accent: #3f7894;
  --accent-hover: #346a82;
  --accent-soft: #dce8ed;

  --success: #678b7b;
  --success-soft: #e4efea;
  --warning: #c49a43;
  --warning-soft: #f5eddc;
  --danger: #c86464;
  --danger-soft: #f5e2e2;

  --titlebar: #191a1c;
  --titlebar-hover: #292b2e;
}
```

Color meanings:

- Blue: primary actions and selected navigation
- Green: completed, active, protected, or successful states
- Yellow: medium priority, pending actions, and warnings
- Red: high priority, overdue items, errors, and destructive actions
- Gray: inactive, archived, disabled, or secondary information

Avoid neon colors, strong gradients, large saturated backgrounds, excessive accent colors, and pure black body text.

---

## 4. Application frame and layout

### Custom title bar

The dark title bar gives EMOR its desktop identity.

- Height: `36–40 px`
- Background: nearly black
- Text and icons: muted white or gray
- Search field: slightly lighter than the title bar
- Empty regions: draggable
- Window controls: minimal line icons with subtle hover backgrounds

It contains a menu or sidebar button, the EMOR wordmark, centered global search, a keyboard-shortcut hint, and minimize, maximize, and close controls. The search control should resemble a compact command-palette trigger.

### Main shell

The application uses a fixed title bar, a persistent main sidebar, and an active-module workspace.

| Element | Recommended size |
|---|---:|
| Title bar | 36–40 px |
| Main sidebar | 200–216 px |
| Secondary notes panel | 240–260 px |
| Page padding | 20–24 px |
| Card padding | 12–16 px |
| Card radius | 10–14 px |
| Form-control height | 34–38 px |
| Sidebar row height | 36–40 px |
| Default body text | 12–14 px |
| Page heading | 18–20 px |
| Major editor heading | 24–28 px |

---

## 5. Main sidebar

Recommended navigation:

```text
User profile

MODULES
Dashboard
Vault
Notes
Tasks
Calendar
Income

TOOLS
Folders
Favorites
Generate Password

Activity Log
Settings
Lock
```

Sidebar styling:

- White background with a one-pixel right border
- Approximately 16 px horizontal padding
- Navigation rows 36–40 px high
- Icons 16–18 px with a 6–8 px label gap
- Rounded hover and selected backgrounds
- Utilities anchored near the bottom
- Small uppercase group headings with increased letter spacing
- Small gray count pills aligned to the right when needed

```css
.sidebar-item[data-selected="true"] {
  background: var(--surface-selected);
  color: var(--text-primary);
  font-weight: 600;
  border-radius: 8px;
}

.sidebar-item:hover {
  background: var(--surface-hover);
}
```

---

## 6. Page structure

Every module follows the same hierarchy:

1. Page heading
2. Short description
3. Main actions and filters
4. Primary content
5. Supporting information

| Relationship | Spacing |
|---|---:|
| Heading to description | 2–4 px |
| Header to content | 16–20 px |
| Section gap | 16 px |
| Card gap | 10–14 px |

Keep headings compact and functional. Avoid oversized marketing-style headings.

---

## 7. Cards and containers

Cards organize related information without looking like floating website widgets.

```css
.card {
  background: var(--surface);
  border: 1px solid var(--border-default);
  border-radius: 12px;
  padding: 14px;
}
```

Use thin borders, white or subtly tinted surfaces, rounded corners, and little or no shadow. Noticeable shadows are reserved for dialogs, popovers, dropdowns, and the command menu.

Card headers may contain a small icon, title, status badge, “View all” action, and overflow menu. Align the identity on the left and supporting actions on the right.

---

## 8. Buttons

### Primary button

Use for the clearest main action, such as creating a note, adding a task, saving changes, or creating a backup.

```css
.button-primary {
  height: 36px;
  padding: 0 14px;
  border-radius: 8px;
  background: var(--accent);
  color: #ffffff;
}
```

### Secondary button

Use a white or muted-gray background, one-pixel border, dark text, and a subtle hover state.

### Icon button

Use a 32–36 px square, 16–18 px centered icon, rounded corners, and a tooltip.

### Destructive button

Use red only for genuinely destructive actions. Require confirmation before permanent deletion.

---

## 9. Forms and controls

Recommended input properties:

- Height: `34–38 px`
- Border radius: `8–10 px`
- Border: `1 px`
- Horizontal padding: `10–12 px`
- Font size: `12–14 px`

The focus state uses a blue border and a subtle blue outer ring without a large glow. Placeholder text must be visibly lighter than entered text. Filters may use compact pill-like select controls.

---

## 10. Icons

Use **Lucide Icons** throughout. Do not mix icon families.

| Context | Size |
|---|---:|
| Navigation | 17 px |
| Inline action | 14–16 px |
| Card | 16–18 px |
| Empty state | 24–32 px |

| Module | Suggested icon |
|---|---|
| Dashboard | `LayoutDashboard` |
| Vault | `KeyRound` |
| Notes | `FileText` |
| Tasks | `SquareCheck` |
| Calendar | `CalendarDays` |
| Income | `TrendingUp` |
| Folders | `Folder` |
| Favorites | `Star` |
| Password Generator | `WandSparkles` |
| Activity | `History` |
| Settings | `Settings` |
| Lock | `LockKeyhole` |

---

## 11. Dashboard

The Dashboard provides summaries rather than duplicating entire modules.

Suggested main-column content:

- Greeting and current date
- Note, task, and credential counters
- Overdue-task banner
- Income chart
- Recent activity or recently used items

Suggested right-column content:

- World clocks
- Upcoming tasks and events
- Vault protection status
- Backup status

Cards may be clickable when they lead to a module. Use a subtle border or background change on hover instead of a dramatic lift.

The Dashboard should answer:

1. What needs my attention?
2. What changed recently?
3. What is coming next?
4. Is my information protected?

---

## 12. Vault

The Vault supports compact list and grid views.

List rows may contain:

- Service icon
- Credential title
- Username or email
- Short description
- Hidden password
- Reveal and copy actions
- Favorite action
- Overflow menu

Grid cards may contain the same information arranged vertically with tags near the top.

Passwords remain hidden by default. Revealing or copying a password provides temporary feedback without exposing it elsewhere. Real credential storage should only be enabled after encryption, key handling, locking, backup, and clipboard behavior have been reviewed.

---

## 13. Notes

Notes use a three-pane desktop arrangement:

```text
Main sidebar | Notes list | Note editor
```

The notes list contains search, a create-note button, folder or category filters, note previews, favorite markers, labels, and modification dates. The selected note uses a muted blue-gray background and a stronger border.

The editor contains:

- Breadcrumb
- Overflow menu
- Note title
- Created and modified timestamps
- Tags
- Compact formatting toolbar
- Editor body

Suggested toolbar tools: heading, lists, bold, italic, strikethrough, link, and code. Use Inter for long note content to protect readability.

---

## 14. Tasks

Tasks are organized into collapsible status groups:

- To Do
- In Progress
- Completed

Each task row may include a checkbox, title, short description, due date, priority, and overflow menu.

Priority colors:

- Low: green
- Medium: yellow
- High: red

Completed tasks use a green checkbox, struck-through title, softer text, and a completion timestamp. Overdue tasks must be noticeable without dominating the screen.

---

## 15. Calendar

The Calendar should support day, week, month, and year views, plus a Today shortcut.

Events use soft status colors instead of solid saturated blocks. Task deadlines appear automatically so users do not create the same information twice. Supporting cards may show open tasks, completed items, monthly income, upcoming tasks, and overdue items.

---

## 16. Search and command palette

Open global search using `Ctrl + K` on Windows or `Cmd + K` on macOS.

Searchable content:

- Notes
- Tasks
- Events
- Income records
- Credential titles and usernames
- Tags and folders

Passwords and decrypted secrets must never be indexed. Results should be grouped by module and support keyboard navigation.

---

## 17. Status badges

Use compact pills or dots for states such as Active, Ready, Completed, Overdue, Locked, Backed up, High priority, and Draft.

- Height: `20–24 px`
- Horizontal padding: `7–9 px`
- Radius: fully rounded or `6 px`
- Font size: `10–12 px`

Avoid using uppercase text inside every badge.

---

## 18. Empty, loading, and error states

Every module needs designed states for:

- No content
- No search results
- Loading
- Failed loading
- Offline operation
- Locked information
- Archived records

Example:

```text
No notes yet

Create your first note to begin building your personal workspace.

[Create note]
```

Use skeleton rows that resemble the final layout during loading. Avoid full-screen spinners for ordinary module loading.

---

## 19. Motion and interaction

Motion should be subtle and functional.

| Interaction | Duration |
|---|---:|
| Button or navigation hover | 120–150 ms |
| Dropdown opening | 150–180 ms |
| Panel transition | 180–220 ms |
| Dialog appearance | 180–220 ms |
| Notification | 200–250 ms |

Use gentle opacity changes, 2–4 px movement, and soft background transitions. Avoid bouncing, large scale animations, excessive sliding, and animated gradients. Respect `prefers-reduced-motion`.

---

## 20. Keyboard behavior

| Shortcut | Action |
|---|---|
| `Ctrl/Cmd + K` | Open global search |
| `Ctrl/Cmd + N` | Create item in active module |
| `Ctrl/Cmd + Shift + N` | Create note |
| `Ctrl/Cmd + Enter` | Save or submit |
| `Ctrl/Cmd + L` | Lock EMOR |
| `Ctrl/Cmd + ,` | Open Settings |
| `/` | Focus page search |
| `Esc` | Close menu or cancel |
| Arrow keys | Navigate results and lists |

All important buttons and form controls require visible keyboard focus states.

---

## 21. Resizable desktop behavior

- Full layout above approximately `1100 px`
- Stack dashboard columns below approximately `1000 px`
- Allow the secondary Notes panel to shrink
- Collapse or hide sidebar labels at narrow widths
- Never allow essential controls to disappear
- Use horizontal scrolling only for dense tables
- Suggested minimum window size: `900 × 620 px`

---

## 22. Dark mode

Dark mode should preserve EMOR’s quiet tone and avoid pure black backgrounds or pure white text.

```css
[data-theme="dark"] {
  --background: #161819;
  --surface: #1c1f20;
  --surface-muted: #242829;
  --surface-hover: #2a2f31;
  --surface-selected: #2d3b42;

  --text-primary: #edf0f1;
  --text-secondary: #aab0b3;
  --text-muted: #777f82;

  --border-subtle: #242829;
  --border-default: #303537;
  --border-strong: #464d50;

  --accent: #5992ac;
}
```

---

## 23. Brand identity

### Name

**EMOR**

Possible interpretations include a personal operating environment, a private memory and organization system, or “more” reversed—suggesting an inward-facing space built around its owner.

### Logo direction

Create a small abstract mark based on one or more of the following:

- The letter E
- A folder or stacked record
- A doorway into a private space
- Connected modules
- A simplified monogram

The mark must remain recognizable at 16–24 px in the title bar. Avoid detailed mascots, gradients, and overly futuristic symbols.

### Brand voice

EMOR’s language is calm, clear, private, reassuring, direct, and non-judgmental.

Suitable examples:

- “Everything important, in one private place.”
- “Your workspace is locked.”
- “Backup completed.”
- “Nothing needs your attention right now.”
- “Welcome back.”

Avoid demanding or gamified language such as “Crush your tasks,” productivity scores, or messages that shame the user for falling behind.

---

## 24. Accessibility and consistency checklist

Before considering a screen complete, confirm that it has:

- Clear visual hierarchy
- Sufficient text and control contrast
- Visible hover, focus, selected, disabled, loading, and error states
- Keyboard access to every important action
- Tooltips for ambiguous icon-only actions
- Comfortable hit areas for controls
- Labels that do not rely on color alone
- Reduced-motion support
- Consistent use of design tokens and shared components
- Usable behavior at the minimum supported window size

---

## 25. Core design principle

Every EMOR screen should answer three questions:

1. Where am I?
2. What needs my attention?
3. What is the clearest next action?

The final visual formula is:

> Geist Mono personality + Inter readability + warm white surfaces + blue-gray selection + thin borders + compact desktop layouts + restrained status colors + privacy-centered interactions.

