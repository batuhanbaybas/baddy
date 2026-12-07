import { createFileRoute } from "@tanstack/react-router";
import { FileReviewPanel } from "@/features/review";

/** `/files/<path>` — a splat route, because workspace-relative file paths contain slashes. */
export const Route = createFileRoute("/_workbench/files/$")({
  component: FileRoute,
});

function FileRoute() {
  const { _splat: filePath = "" } = Route.useParams();
  return <FileReviewPanel filePath={filePath} />;
}
