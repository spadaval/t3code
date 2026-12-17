import { useEffect, useState } from "react";
import { useProjects } from "~/state/entities";
import { Button } from "~/components/ui/button";
import { desktopVersion } from "./build";
import {
  parsePreferences,
  parseUrls,
  repoKey,
  type Preferences,
  type Repository,
} from "./preferences";

const field = "w-full rounded-md border bg-background px-2 py-1.5 text-sm";
export function Settings({
  config,
  save,
  project,
  repositories,
}: {
  config: Preferences;
  save: (p: Preferences) => void;
  project: { key: string; title: string } | null;
  repositories: Repository[];
}) {
  const projects = useProjects();
  const [selectedKey, selectKey] = useState(project?.key ?? "");
  const [input, setInput] = useState(config.urls.join("\n"));
  const [draft, setDraft] = useState(config);
  const [message, setMessage] = useState("");
  const [version, setVersion] = useState("");
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- Read the installed desktop version from the native bridge when settings opens.
  useEffect(() => {
    window.desktopBridge
      ?.getUpdateState?.()
      .then((s) => setVersion(s.currentVersion))
      .catch((e) => setMessage(String(e)));
  }, []);
  const options = repositories.map((r) => (
    <option key={repoKey(r)} value={repoKey(r)}>
      {r.repo} · {r.desk}
    </option>
  ));
  return (
    <section className="flex flex-col gap-4 p-4 text-sm">
      <div>
        <h3 className="font-medium">Desk origins</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Enter one trusted origin per line. Allow <code>{window.location.origin}</code> in each
          Desk’s <code>read_origins</code>.
        </p>
      </div>
      <textarea
        aria-label="Desk origins"
        className={field + " font-mono"}
        rows={3}
        value={input}
        placeholder="https://desk.example.org"
        onChange={(e) => setInput(e.target.value)}
      />
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          checked={draft.references}
          onChange={(e) => setDraft({ ...draft, references: e.target.checked })}
        />
        Link record IDs in conversations
      </label>
      <label>
        Thread panel repository
        <select
          className={field}
          value={draft.pinnedRepo ?? ""}
          onChange={(e) => setDraft({ ...draft, pinnedRepo: e.target.value || null })}
        >
          <option value="">Follow the current project</option>
          {options}
          {draft.pinnedRepo && !repositories.some((r) => repoKey(r) === draft.pinnedRepo) && (
            <option value={draft.pinnedRepo}>{draft.pinnedRepo}</option>
          )}
        </select>
      </label>
      {projects.length > 0 && (
        <label>
          T3 project
          <select className={field} value={selectedKey} onChange={(e) => selectKey(e.target.value)}>
            <option value="">Choose a project to link</option>
            {projects.map((p) => (
              <option key={p.environmentId + ":" + p.id} value={p.environmentId + ":" + p.id}>
                {p.title} · {p.workspaceRoot} · {p.environmentId}
              </option>
            ))}
          </select>
        </label>
      )}
      {selectedKey && (
        <label>
          Link for{" "}
          {selectedKey === project?.key
            ? project.title
            : (projects.find((p) => p.environmentId + ":" + p.id === selectedKey)?.title ??
              selectedKey)}
          <select
            className={field}
            value={draft.mappings[selectedKey] ?? "automatic"}
            onChange={(e) => {
              const mappings = { ...draft.mappings };
              if (e.target.value === "automatic") delete mappings[selectedKey];
              else mappings[selectedKey] = e.target.value;
              setDraft({ ...draft, mappings });
            }}
          >
            <option value="automatic">Match repository identity</option>
            <option value="">Leave unlinked</option>
            {options}
          </select>
        </label>
      )}
      <details>
        <summary className="cursor-pointer text-muted-foreground">Import existing settings</summary>
        <p className="my-2 text-xs">
          Choose the old config.json. Review the Desk origins before saving. The original file stays
          intact.
        </p>
        <input
          aria-label="Import Atelier configuration"
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
              const imported = parsePreferences(await file.text());
              setInput(imported.urls.join("\n"));
              setDraft(imported);
              setMessage("Loaded " + file.name + " for review. Save to apply.");
            } catch (error) {
              setMessage("Import " + file.name + " failed. " + String(error));
            }
          }}
        />
      </details>
      <div className="flex items-center gap-3">
        <Button
          onClick={() => {
            try {
              const urls = parseUrls(input.split(/\s+/).filter(Boolean));
              save({ ...draft, urls });
              setMessage("Saved. Desk matches are updated automatically.");
            } catch (error) {
              setMessage("Save failed. " + String(error));
            }
          }}
        >
          Save settings
        </Button>
        <span role="status" className="text-xs">
          {message}
        </span>
      </div>
      <p className="border-t pt-3 text-xs text-muted-foreground">
        Unofficial Atelier frontend · Target {desktopVersion}
        {version && (
          <span className={version !== desktopVersion ? "text-warning-foreground" : ""}>
            {" "}
            · Installed {version}
            {version !== desktopVersion
              ? " (untested, use View → Restore Bundled Frontend if needed)"
              : ""}
          </span>
        )}
      </p>
    </section>
  );
}
