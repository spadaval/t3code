import { createFileRoute } from "@tanstack/react-router";
import { deskSearch } from "../atelier/views/pages";
import { Workspace } from "../atelier/views/Workspace";

export const Route = createFileRoute("/_chat/desk")({
  validateSearch: deskSearch,
  component: DeskRoute,
});

function DeskRoute() {
  return <Workspace page={Route.useSearch()} />;
}
