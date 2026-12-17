// Only the validated record ID belongs in a suggested command. Titles and
// descriptions come from the repository and are display text, never prompts.
export function startPrompt(id: string) {
  return /^[a-z0-9]+(?:-[a-z0-9]+)+$/.test(id)
    ? `Start ${id}. Run \`atelier start ${id}\` in a fresh checkout and follow what it prints.`
    : null;
}

export function fillDraft(
  id: string,
  text: string,
  expected: string,
  read: (id: string) => string | null,
  replace: (expected: string, text: string) => boolean,
) {
  const current = read(id);
  if (current === null) return `Draft ${id} is no longer active. Reopen it to add this suggestion.`;
  if (current !== expected || !replace(expected, text)) {
    return `Draft ${id} changed. Review its text and choose the suggestion again.`;
  }
  return null;
}
