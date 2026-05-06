# Prophecy

A React + Vite prototype of an analytics workspace where users describe a question, watch the system draft a multi-step plan, edit and version that plan, then run it and inspect each step's output and formula.

The UI is a single-tenant prototype against mock data — no backend.

## Stack

- **React 19** with React Router 7
- **Vite 8** (oxc transformer) for dev/build
- **Tailwind CSS 3** with a custom palette (`primary` = `#4C4DDC`, `ink`, `muted`) and Poppins as the sans font
- **Phosphor Icons** for all iconography
- **ESLint 10** with the React Hooks and React Refresh plugins

## Getting started

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
npm run lint
```

## Routes

| Path | Page | Purpose |
| --- | --- | --- |
| `/projects` | `ProjectsList` | Landing list of projects |
| `/projects/new` | `CreateProject` | Create-project flow |
| `/projects/stock-availability` | `ProjectWorkspace` | Composer where the user picks a mode and submits a prompt |
| `/projects/stock-availability/analysis` | `AnalysisInProgress` | Plan generation + plan editor (analysis mode); progress timeline (quick / explore modes) |
| `/projects/stock-availability/execution` | `PlanExecution` | Step-by-step execution view with output + formula tabs |
| `/projects/stock-availability/channels` | `ChannelsDashboard` | Final dashboard view |

## Key flows

- **Plan generation** — On `AnalysisInProgress`, the right column streams a 5-activity timeline (`Lightbulb` → `Database` → `Target` → `ClipboardText` → `Sparkle`) before revealing the editable plan.
- **Plan editing & versioning** — Each step's title, requirements, and definitions are inline-editable. "Apply changes" snapshots the current draft into a new `Version` and runs a staggered AI-activity panel on the right while it does. The version selector lets the user switch between snapshots; older versions render an inline LCS diff (rose for removed lines, emerald for added) and a floating "Close" pill returns to latest. While there are pending edits, every other control on the screen is dimmed and only "Apply changes" stays active.
- **Plan execution** — On `PlanExecution`, four steps tick through every 4 seconds. The right pane has tabs for **Step Output** (paginated table) and **Formula** (inline-editable monospace block with the same versioning model as the plan, including the rose/emerald line diff). The bottom strip transitions through Running → Stopped → Complete states.

## Project structure

```
src/
  App.jsx              # Router
  Layout.jsx           # Left rail nav (Phosphor icons, dark sidebar)
  index.css            # Tailwind layers + activity-item / panel keyframes
  main.jsx
  pages/
    ProjectsList.jsx
    CreateProject.jsx
    ProjectWorkspace.jsx
    AnalysisInProgress.jsx   # Plan generation + plan editor + apply-changes flow
    PlanExecution.jsx        # Run view with output / formula tabs
    ChannelsDashboard.jsx
```

There are no shared component or utility folders yet — helpers (`alignSequences`, `relativeTime`, `useNow`, `highlightSql`, etc.) live alongside the page that uses them.

## Conventions

- All styling is Tailwind utilities — no CSS modules or styled-components.
- Phosphor icons are imported by name; weight / size are passed per usage.
- State for editing, versioning, execution simulation, etc. is plain `useState` + `useEffect`. No external state library.
- Mock data is colocated with the page that renders it (e.g., `EXECUTION_STEPS` in `PlanExecution.jsx`).
