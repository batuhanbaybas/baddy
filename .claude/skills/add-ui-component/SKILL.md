---
name: add-ui-component
description: Adds a new React UI component or extends an existing one — first checks for duplicates, decides the Atomic Design layer (atom/molecule/organism/template) or whether it belongs to a feature, and writes it with typed, any-free props. Use for any work that adds a button, list, panel, form element, etc. to the UI.
---

# Adding a UI component

## 1. Search first — duplication is forbidden
Before writing, scan the existing components:

```bash
ls src/shared/ui/atoms src/shared/ui/molecules src/shared/ui/organisms src/shared/ui/templates
```
Then Grep for similar names/roles (`Button`, `List`, `Row`, `Panel`, `Badge`...) in both `src/shared/ui` and `src/features/*/ui`.

- **An identical one exists** → use it.
- **A similar one exists with a small difference** → extend it with a new `variant`/`size`/slot prop; do not break existing usages.
- **Nothing exists** → continue.

## 2. Where does it belong?
```
Does it take a domain type (Comment, FileChange, ReviewSession...)?
├─ Yes → src/features/<feature>/ui/<Name>/
└─ No  → src/shared/ui/<layer>/<Name>/
    ├─ Single element, single responsibility, needs no other atoms (except Icon) → atoms
    ├─ A few atoms combined for one purpose                                     → molecules
    ├─ A self-contained UI section, may hold internal UI state                  → organisms
    └─ Layout only, content comes via slots/children                            → templates
```
When unsure, pick the lower layer and tell the user.

## 3. File structure
```
<Name>/
  <Name>.tsx
  <Name>.module.css
  index.ts            # export { Name } from "./Name"; export type { NameProps } from "./Name";
```
Then add it to the layer's `index.ts` barrel.

## 4. Reference examples
Look at these existing files instead of copying a template:
- Atom: `src/shared/ui/atoms/Button/Button.tsx` — extends native props via `ComponentPropsWithRef<"button">`, `variant`/`size` unions, classes via `cn()`.
- Molecule: `src/shared/ui/molecules/EmptyState/EmptyState.tsx` — content and action via `ReactNode` slots.

Checklist:
- No `any`; event/handler types come from React's types (`MouseEvent<HTMLButtonElement>`, etc.).
- React 19: `ref` arrives as a regular prop; do not use `forwardRef`.
- No unnecessary `useMemo`/`useCallback` (React Compiler is on).
- Color, spacing, radius → `tokens.css` variables.
- Accessibility: `aria-label` is mandatory on icon-only buttons (make it required in the type), keyboard focusable.
- No feature imports or domain types in shared components.
- Comments in English.

## 5. Clean up duplication
If the new component can replace similar hand-written JSX elsewhere in the code, migrate those places to the new component too.

## 6. Verify
`yarn typecheck` and `yarn lint`, then the `verify-change` skill.
