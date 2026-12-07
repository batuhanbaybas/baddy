---
name: add-ui-component
description: Adds a new React UI component or extends an existing one — first checks for duplicates, then either pulls a shadcn/ui primitive (React Aria base) via the CLI or composes one in the right Atomic Design layer, styled with Tailwind and typed without any. Use for any work that adds a button, list, panel, dialog, menu, form element, etc. to the UI.
---

# Adding a UI component

Stack: shadcn/ui primitives (base library: React Aria) + Tailwind CSS v4, organized with Atomic Design under `src/shared/ui/`. Rules: `.claude/rules/react-frontend.md`.

## 1. Search first — duplication is forbidden
```bash
ls src/shared/ui/primitives src/shared/ui/atoms src/shared/ui/molecules src/shared/ui/organisms src/shared/ui/templates
```
Then Grep for similar names/roles (`Button`, `List`, `Row`, `Panel`, `Badge`...) in both `src/shared/ui` and `src/features/*/ui`.

- **An identical one exists** → use it.
- **A similar one exists with a small difference** → extend it with a new `cva` variant/size or a slot prop; do not break existing usages.
- **Nothing exists** → continue.

## 2. Does shadcn already provide it?
Check the shadcn component list (ui.shadcn.com/docs/components) and the installed version (`shadcn` in `package.json`). If shadcn has it, **add it with the CLI — never hand-write it**:

```bash
npx shadcn@latest add <name> --dry-run   # preview files and dependencies
npx shadcn@latest add <name> -y
```
- Files land in `src/shared/ui/primitives/` (the `ui` alias in `components.json`). Keep them there even if they are conceptually molecules/organisms (Dialog, Menu): the CLI cannot place them elsewhere, and moving them breaks future `add`/updates.
- Export the new file from `src/shared/ui/primitives/index.ts`.
- New dependencies the CLI adds: tell the user which ones.
- Then make it pass our strict checks (`yarn typecheck`, `yarn lint`); fix the generated code in place if needed.

If shadcn does not provide it (e.g. a file Tree), build it from `react-aria-components` inside `src/shared/ui/` (never in features) following the same patterns as the primitives: `data-slot`, `cva` variants, `cn()`, Tailwind, React Aria state via data attributes.

## 3. Composing our own component — where does it belong?
```
Does it take a domain type (Comment, FileChange, ReviewSession...)?
├─ Yes → src/features/<feature>/ui/<Name>/
└─ No  → src/shared/ui/<layer>/<Name>/
    ├─ Small single-purpose element built on one primitive → atoms
    ├─ A few primitives/atoms combined for one purpose       → molecules
    ├─ A self-contained UI section, may hold internal UI state → organisms
    └─ Layout only, content comes via slots/children         → templates (build on Grid/GridItem)
```
When unsure, pick the lower layer and tell the user.

File structure for our own layers:
```
<Name>/
  <Name>.tsx
  index.ts            # export { Name } from "./Name"; export type { NameProps } from "./Name";
```
Then add it to the layer's `index.ts` barrel.

### Layout inside the component
Arrange page/section content with `Grid` + `GridItem` from `@/shared/ui` (12 columns, container-query spans such as `span={{ base: 12, md: 6 }}`, gutter `gap` prop). Do not write `grid-cols-*`, fractional widths or ad-hoc gaps. Flexbox is fine for one-dimensional alignment within the component. Rules: section 7 of `.claude/rules/react-frontend.md`.

## 4. Reference examples
- Primitive: `src/shared/ui/primitives/button.tsx` — React Aria `Button` + `cva` variants + `data-slot`.
- Molecule: `src/shared/ui/molecules/EmptyState/EmptyState.tsx` — composes the `empty` primitives behind a simple props API.
- Template: `src/shared/ui/templates/Grid/Grid.tsx` — the 12-column grid; span → class mapping is a pure, tested function (`gridClasses.ts`).

Checklist:
- No `any`; event/handler types come from React / React Aria types.
- React 19: `ref` arrives as a regular prop; do not use `forwardRef`.
- No unnecessary `useMemo`/`useCallback` (React Compiler is on).
- Tailwind semantic utilities only (`bg-primary`, `text-muted-foreground`, `bg-diff-added`...); no hard-coded colors or arbitrary color values. Missing token → add it to `src/app/styles/global.css`.
- Accept and merge a `className` prop with `cn()`.
- Accessibility: `aria-label` is mandatory on icon-only buttons (make it required in the type); keep React Aria's keyboard and focus behavior intact.
- No feature imports or domain types in shared components.
- Comments and UI text in English.

## 5. Clean up duplication
If the new component can replace similar hand-written JSX or copied class lists elsewhere, migrate those places too.

## 6. Verify
`yarn typecheck` and `yarn lint`, then the `verify-change` skill.
