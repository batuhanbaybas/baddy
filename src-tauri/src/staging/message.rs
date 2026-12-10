//! Asking the agent for a commit message: what it is shown (the staged changes) and how its answer is
//! cleaned up. Running the agent itself is done by the command (`commands/staging.rs`).

use std::path::Path;

use crate::error::{AppError, AppResult};
use crate::worktrees::run_git;

/// Longest staged diff sent to the agent, in characters; the rest is replaced by a note.
const MAX_DIFF_CHARS: usize = 24_000;
/// Longest first line of a commit message; the agent is asked to stay under it.
const SUBJECT_LIMIT: usize = 72;

/// The staged changes as the agent sees them.
#[derive(Debug, PartialEq, Eq)]
pub struct StagedDiff {
    /// `git diff --stat`: which files and how many lines.
    pub summary: String,
    /// The diff itself, cut at [`MAX_DIFF_CHARS`].
    pub diff: String,
}

/// What is staged, or `InvalidInput` when nothing is.
pub fn staged_diff(root: &Path) -> AppResult<StagedDiff> {
    let summary = run_git(root, &["diff", "--cached", "--no-color", "--stat"])?;
    if summary.is_empty() {
        return Err(AppError::InvalidInput("no files are staged".into()));
    }
    let diff = run_git(root, &["diff", "--cached", "--no-color", "--unified=2"])?;
    Ok(StagedDiff {
        summary,
        diff: truncate(&diff, MAX_DIFF_CHARS),
    })
}

fn truncate(text: &str, max_chars: usize) -> String {
    match text.char_indices().nth(max_chars) {
        None => text.to_owned(),
        Some((end, _)) => format!("{}\n… (the rest of the diff is left out)", &text[..end]),
    }
}

/// The message to the agent. It gets the diff itself, so it needs no tools (and baddy refuses any it asks for).
pub fn commit_prompt(staged: &StagedDiff) -> String {
    format!(
        "Write a git commit message for the staged changes below.\n\
         Rules: a short subject line in the imperative mood (at most {SUBJECT_LIMIT} characters, no trailing period), \
         then, only if the change needs it, a blank line and a few plain sentences on what changed and why. \
         Describe the change, not the files one by one. Do not use tools. \
         Reply with the commit message only: no quotes, no code fences, no preamble.\n\n\
         Changed files:\n{}\n\nDiff:\n{}\n",
        staged.summary, staged.diff
    )
}

/// The agent's reply as a commit message: surrounding whitespace, a wrapping code fence or quotes removed.
pub fn clean_commit_message(reply: &str) -> String {
    let mut text = reply.trim();
    if let Some(inner) = text.strip_prefix("```") {
        // Drop the fence's language tag line and the closing fence.
        let inner = inner.split_once('\n').map_or("", |(_, rest)| rest);
        text = inner.trim_end().trim_end_matches("```").trim();
    }
    let text = text
        .strip_prefix('"')
        .and_then(|rest| rest.strip_suffix('"'))
        .unwrap_or(text);
    text.trim().to_owned()
}

#[cfg(test)]
mod tests {
    use std::fs;

    use super::super::actions::stage_files;
    use super::super::test_support::repository;
    use super::*;

    #[test]
    fn strips_fences_quotes_and_whitespace_from_the_reply() {
        assert_eq!(
            clean_commit_message("  Fix login\n\nBody.\n "),
            "Fix login\n\nBody."
        );
        assert_eq!(clean_commit_message("```\nFix login\n```"), "Fix login");
        assert_eq!(
            clean_commit_message("```text\nFix login\n\nWhy.\n```\n"),
            "Fix login\n\nWhy."
        );
        assert_eq!(clean_commit_message("\"Fix login\""), "Fix login");
        assert_eq!(clean_commit_message("   "), "");
    }

    #[test]
    fn cuts_a_long_diff_on_a_character_boundary() {
        assert_eq!(truncate("short", 10), "short");
        let cut = truncate("ééééé", 2);
        assert!(cut.starts_with("éé\n"), "{cut}");
    }

    #[test]
    fn shows_the_agent_only_what_is_staged() {
        let (_dir, root) = repository();
        assert!(matches!(staged_diff(&root), Err(AppError::InvalidInput(_))));

        fs::write(root.join("edit.txt"), "two\n").unwrap();
        fs::write(root.join("keep.txt"), "changed\n").unwrap();
        stage_files(&root, &["edit.txt".to_owned()]).unwrap();
        let staged = staged_diff(&root).unwrap();
        assert!(staged.summary.contains("edit.txt") && !staged.summary.contains("keep.txt"));
        assert!(staged.diff.contains("+two") && !staged.diff.contains("changed"));
        let prompt = commit_prompt(&staged);
        assert!(
            prompt.contains("edit.txt") && prompt.contains("Reply with the commit message only")
        );
    }
}
