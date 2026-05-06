# Claude Code notes for Prophecy

Prototype-grade React + Vite app. No backend, no tests, no TypeScript. Mock data is hard-coded inside each page.

## Run / verify

- `npm run dev` — Vite dev server on `http://localhost:5173`. Long-running; treat it as a background process.
- `npm run lint` — ESLint 10 with React-Hooks rules. Run after non-trivial changes.
- `npm run build` — sanity check for production bundling.
- There are no tests. Verify changes by clicking through the relevant flow in the browser.

## Stack quirks

- **Vite 8 uses the oxc transformer.** Parse errors appear as `[PARSE_ERROR]` in the dev-server log. They're frequently caused by JSX whose ternary / fragment isn't closed — open `/private/tmp/claude-501/.../tasks/<id>.output` to see them.
- **Tailwind is JIT.** Dynamic class names (`bg-${color}`) won't be picked up; only literal strings present in source are emitted.
- **Phosphor's `Function` icon must be aliased** because `Function` shadows the global. We use `Function as FunctionIcon`.
- **`@phosphor-icons/react` is large.** Always import named icons (`import { Play, Stop } from '@phosphor-icons/react'`) — never the whole package.

## Routing

`src/App.jsx` is a `<BrowserRouter>` with all routes nested under `<Layout>`. Layout provides the dark left rail. New pages should be a route inside `Layout` and live in `src/pages/`.

## Patterns to follow

- **Versioning** — `AnalysisPlanView` (steps) and `FormulaView` (per-step formula in `PlanExecution`) both implement the same versioning model: `versions: Version[]`, `currentVersionId`, separate `draft` for the latest version's editable buffer, and `isReadOnly = currentVersionId !== latestVersionId`. When you add another versioned surface, mirror this shape.
- **Inline diff on read-only versions** — Use the LCS helper (`alignSequences` in `AnalysisInProgress.jsx`, `alignLines` in `PlanExecution.jsx`) to mark `removed` (rose) / `added` (emerald) / `unchanged` rows. The "Close" pill (`DiffNoticePill` / `FormulaDiffPill`) sits absolute at `bottom-20` to clear any sticky bottom strip.
- **Activity timelines** — Two flavours coexist:
  - The **AI Activity Panel** (`AIActivityPanel`) is a slide-in right column shown during "Apply changes". Items append at the top, fade in via the `activity-enter` keyframe in `src/index.css`.
  - The **Step timeline** (`StepIndicator` + `StepRow` in `AnalysisInProgress.jsx`, also in `PlanExecution.jsx`) renders a vertical list with primary connectors between completed steps. Used for plan-generation loading and execution navigation.
- **Editable text** — `EditableText` in `AnalysisInProgress.jsx` is the click-to-edit primitive. Don't add a parallel implementation; if a new field needs to be editable, use this component.
- **Locked UI while editing** — When `editedCount > 0` on the plan, `lockedByEdits` dims everything except the Apply changes button. Carry this rule into any new screen with an Apply-style commit action.
- **SQL highlighting** is regex-based (`highlightSql` in `PlanExecution.jsx`). It's intentionally minimal — keywords get `text-primary-700 font-semibold`, nothing else. Don't pull in a syntax-highlighting library.

## What not to do

- **Don't add a state library.** Plain `useState` + `useEffect` is the rule.
- **Don't extract helpers into `src/lib/` or `src/utils/` yet.** They live next to the page that uses them. If two pages start needing the same helper, that's the trigger to extract.
- **Don't introduce TypeScript** in this repo — the tooling isn't set up for it.
- **Don't add a "Restore this version" button** to the plan view — explicitly excluded from the design.
- **Don't auto-follow the running execution step** after the user has manually picked a different one. `userPickedStep` in `PlanExecution.jsx` enforces that.

## Color tokens

Defined in `tailwind.config.js`:

- `primary-500` `#4C4DDC` (with 50–900 ramp)
- `ink-900` / `ink-800`
- `muted` (`#757A97`), `muted-soft`, `muted-line`
- `line-100` / `line-200`

Use these instead of stock Tailwind `slate` / `gray` / `indigo` for anything design-system-aligned.

## When wiring a new page

1. Create `src/pages/<Name>.jsx`.
2. Add the route inside `Layout` in `src/App.jsx`.
3. If the page has a left navigator + content split, follow the `PlanExecution.jsx` proportions: `w-[420px]` left aside, `flex-1` right section, sticky bottom strip if needed.
4. If the page submits a prompt, navigate with `useNavigate` and pass any state via the second argument (`{ state: { prompt, mode } }`).
