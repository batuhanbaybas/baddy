/** Why `name` cannot be a new branch name, or `null` when it can. Git has the last word; this catches the usual slips. */
export function validateBranchName(name: string, existing: readonly string[]): string | null {
  const trimmed = name.trim();
  if (trimmed.length === 0) return "Enter a branch name.";
  if (/\s/.test(trimmed)) return "A branch name cannot contain spaces. Use - instead.";
  if (trimmed.startsWith("-")) return "A branch name cannot start with -.";
  if (trimmed.includes("..") || /[~^:?*[\\]/.test(trimmed) || trimmed.endsWith(".") || trimmed.endsWith("/")) {
    return "That is not a valid branch name.";
  }
  if (existing.includes(trimmed)) return `A branch named ${trimmed} already exists.`;
  return null;
}

/** The branches that can be deleted: every one but the checked-out branch. */
export function deletableBranches(branches: readonly string[], current: string | null): string[] {
  return branches.filter((branch) => branch !== current);
}
