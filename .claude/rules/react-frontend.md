---
paths:
  - "src/**/*.{ts,tsx,css}"
---

# React / TypeScript rules

These rules are **non-negotiable**. If a situation seems to require breaking one, do not bend the rule — ask the user.

## 1. Architecture: Feature-based + Atomic Design

```
src/
  app/                      # app shell: providers, layout, routing, global styles, shortcuts
  shared/                   # feature-INDEPENDENT code usable anywhere
    ui/
      atoms/                # Button, IconButton, Icon, Input, Badge, Kbd, Spinner, Tooltip...
      molecules/            # SearchField, LabeledInput, MenuItem, Tabs, EmptyState...
      organisms/            # Panel, SplitPane, Toolbar, Dialog, ContextMenu...
      templates/            # page skeletons: ReviewLayout (slot-based, data-agnostic)
    hooks/                  # useHotkey, useDisclosure, useResizeObserver...
    lib/                    # pure helpers (cn, format, assert)
    types/                  # shared domain types (mirror the Rust types)
  features/
    <feature>/              # workspace, editor, review, export...
      ui/                   # feature-specific components (they COMPOSE shared/ui)
      model/                # store (Zustand), selectors, pure domain logic
      api/                  # this feature's Tauri command wrappers
      lib/                  # feature-internal helpers
      index.ts              # PUBLIC API — the only export surface
  lib/
    tauri/                  # invoke() core, AppError normalization
```

### Dependency direction (one-way, never reversed)
`app → features → shared`
- `shared/` never imports anything from `features/` or `app/`.
- A feature never imports another feature's **internal** files; only through `features/<x>/index.ts`.
- Atomic layers only import **downward**: organism → molecule → atom. An atom imports nothing but other atoms (exceptions such as Icon).

These are enforced by `no-restricted-imports` in `eslint.config.ts`.

### Atomic layer definitions
- **Atom:** single-responsibility, stateless (controlled props only if needed), domain-agnostic element.
- **Molecule:** a combination of a few atoms serving one purpose.
- **Organism:** a self-contained section of the UI; combines molecules/atoms, may hold internal UI state but **knows no domain data**.
- **Template:** layout only; receives content via `children`/slot props.
- **Every domain-aware component** (one that takes types such as `Comment` or `FileChange`) goes under `features/<x>/ui/`, never into shared.

## 2. Component duplication is FORBIDDEN
- Before writing a new component, **search** `src/shared/ui/` and the relevant `features/*/ui/` (Glob/Grep). If something similar exists, use it or extend it with a prop/variant.
- When the same JSX structure appears in two places (a button style, list row, or header+action layout repeated 2+ times), extract it into a shared component immediately.
- Visual differences are solved with `variant` / `size` props (union types: `variant: "primary" | "ghost" | "danger"`), never with a copied component.
- If a feature-specific component is needed by a second feature: move it to `shared/ui` if it is domain-agnostic; otherwise export it from the owning feature's `index.ts`.
- Raw HTML elements (`<button>`, `<input>`) are not used in feature code; always use the shared atom.

## 3. TypeScript
- **`any` is strictly forbidden** — explicit (`: any`), implicit, `as any`, `any[]`, `Record<string, any>` and the `Function` type included. ESLint enforces `@typescript-eslint/no-explicit-any` and the `no-unsafe-*` rules as errors.
- Unknown data → `unknown` + type guard / schema validation (external JSON, `.baddy/` files, Tauri responses).
- Type assertions with `as` only when unavoidable, with a comment explaining why; `as unknown as T` is forbidden.
- `// @ts-ignore` is forbidden; `// @ts-expect-error` only with a description and only temporarily.
- Instead of non-null assertions (`!`), narrow or use the `assert` helper from `@/shared/lib`.
- Props types are declared as `type XProps = {...}` next to the component; atoms that wrap an HTML element extend native props via `ComponentPropsWithRef<"button">` (React 19: `ref` is a regular prop).
- Model state with discriminated unions (`{ status: "loading" } | { status: "ready"; data: T } | { status: "error"; error: AppError }`), not piles of boolean flags.
- Use `as const` objects + union types instead of `enum`.

## 4. React
- Function components + hooks only. Use React 19 features: `ref` as a prop (no `forwardRef`), `use`, `useActionState`, `useOptimistic` where appropriate.
- Write for the React Compiler: no unnecessary `useMemo`/`useCallback`; follow the Rules of React strictly (rules of hooks, no side effects during render, no mutation of props/state).
- Named exports. No `default export` (except where lazy loading requires it).
- File names: components `PascalCase.tsx`, hooks `useX.ts`, everything else `camelCase.ts`. Every component lives in its own folder: `Button/Button.tsx`, `Button/Button.module.css`, `Button/index.ts`.
- Split a component once it grows beyond ~150 lines.
- Imports use the `@/` alias (`@/shared/ui`, `@/features/review`); no deep relative imports like `../../..`. The alias is defined in `tsconfig.json` (`paths`) and `vite.config.ts` (`resolve.alias`). Relative imports within the same folder are fine.
- Every atomic layer and feature is exposed through an `index.ts` barrel; no imports of internal file paths from outside.

## 5. Tauri calls
- `invoke()` is only used in `src/lib/tauri/` (via `call<T>()`) and `features/*/api/`. No direct `invoke` inside UI components.
- Rust errors are normalized to `AppError` (`{ kind: AppErrorKind; message: string }`).

## 6. State
- Local UI state → `useState` / `useReducer`.
- State shared across features → one Zustand store per feature (`features/<x>/model/store.ts`), read through selectors (never subscribe to the whole store).
- Disk/Rust is the single source of truth; a store is a cache.

## 7. Styling
- CSS Modules + design tokens in `src/app/styles/tokens.css` (color, spacing, radius, font). Never hard-code colors/pixel values; use tokens.
- Light/dark themes work through the tokens.
