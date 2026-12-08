---
name: add-route
description: Adds a new page/route with TanStack Router (file-based, hash history) — creates the route file, composes a template with feature components, wires typed params/search and navigation. Use when the app needs a new screen or URL.
---

# Adding a route

Rules: section 8 of `.claude/rules/react-frontend.md`. Check the installed `@tanstack/react-router` version in `package.json` and confirm APIs against tanstack.com/router (React, file-based routing) before writing.

## 1. Create the route file
Routes live in `src/app/routes/`. The file name is the path:

| File | URL |
|---|---|
| `_workbench/route.tsx` | pathless layout (no URL segment) — renders `WorkbenchLayout` with `<Outlet />` |
| `_workbench/index.tsx` | `/` |
| `_workbench/w/$workspaceId/files/$.tsx` | `/w/:workspaceId/files/<any/nested/path>` (splat, param `_splat`) |
| `_workbench/review/$fileId.tsx` | `/review/:fileId` |
| `-helpers.ts` | ignored (prefix `-`) |

**Where does the new screen go?** If it belongs in the workbench center pane, put it under `_workbench/` so it renders into the layout's `<Outlet />` and the side panels and agent input stay mounted. Only a screen that replaces the whole workbench goes next to `_workbench/`. UI that must persist across child routes belongs in the layout route, never in a child.

```tsx
import { createFileRoute } from "@tanstack/react-router";
import { SomeFeatureView } from "@/features/some-feature";

export const Route = createFileRoute("/_workbench/review/$fileId")({
  component: ReviewPage,
});

function ReviewPage() {
  const { fileId } = Route.useParams();
  return <SomeFeatureView fileId={fileId} />;
}
```

- The dev server's router plugin regenerates `src/app/routeTree.gen.ts` on save. Never edit it by hand; commit the regenerated file.
- Keep the route thin: template + feature components only. Logic belongs in the feature (`model/`, `lib/`, `api/`).
- Export only `Route`; keep the component file-local so the router plugin can code-split it (React Refresh's export rule is off for route files because the plugin handles their HMR).

## 2. Typed search params (if needed)
Validate with `validateSearch` returning a typed object — parse `unknown` input, no `any`:

```ts
validateSearch: (search: Record<string, unknown>): { side: "old" | "new" } => ({
  side: search.side === "old" ? "old" : "new",
}),
```

## 3. Data loading (if needed)
Use a `loader` that calls the feature's `api/` functions (which go through `call<T>()`); never `invoke` from a route.

## 4. Navigation
Use `<Link to="/review/$fileId" params={{ fileId }}>` or `useNavigate()`. Never build URLs by string concatenation or touch `window.location` (hash history manages the URL).

## 5. Verify
`yarn typecheck` and `yarn lint`, then open the route on the dev server (`yarn dev`) and check the console is clean. No route/UI tests.
