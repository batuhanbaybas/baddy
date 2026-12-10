/** The folder name a clone gets (what Rust uses too): the last part of the address without `.git`. */
export function repoNameFromUrl(url: string): string | null {
  const last = url.trim().replace(/\/+$/, "").split(/[/:]/).at(-1) ?? "";
  const name = (last.endsWith(".git") ? last.slice(0, -4) : last)
    .replace(/[^A-Za-z0-9._-]/g, "-")
    .replace(/^[.-]+|[.-]+$/g, "");
  return name === "" ? null : name;
}

/** What is wrong with the repository address, in plain words; `null` when it looks usable (Rust checks again). */
export function validateRepoUrl(url: string): string | null {
  const value = url.trim();
  if (value === "") return "Enter the address of the repository.";
  if (value.startsWith("-") || /\s/.test(value)) return "The address must not contain spaces.";
  const isUrl = /^(https?|ssh|git):\/\//.test(value);
  const isScp = /^[^/:\s]+@[^/:\s]+:.+/.test(value);
  if (!isUrl && !isScp) return "Use an address like https://github.com/you/app.git or git@github.com:you/app.git.";
  return repoNameFromUrl(value) === null ? "Could not tell the repository's name from this address." : null;
}
