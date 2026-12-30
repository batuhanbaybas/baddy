//! `rules.json` in the app data folder: the user's standing instructions for the agent, either for every project
//! or for one. They live outside the project folders, so they never reach git.

use std::path::Path;

use serde::{Deserialize, Serialize};

use super::store::{FORMAT_VERSION, read_versioned, write_atomic};
use crate::error::{AppError, AppResult};

/// One rule (`Rule` in src/shared/types/rules.ts).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct Rule {
    pub id: String,
    pub title: String,
    pub body: String,
    pub enabled: bool,
    /// The project folder the rule is for; `None` = every project.
    pub project_path: Option<String>,
}

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct RulesFile {
    pub version: u32,
    pub rules: Vec<Rule>,
}

pub fn read_rules(path: &Path) -> AppResult<Option<RulesFile>> {
    read_versioned(path, |file: &RulesFile| file.version)
}

pub fn write_rules(path: &Path, file: &RulesFile) -> AppResult<()> {
    if file.version != FORMAT_VERSION {
        return Err(AppError::InvalidInput(format!(
            "rules version {}",
            file.version
        )));
    }
    let json = serde_json::to_vec_pretty(file).map_err(|e| AppError::Internal(e.to_string()))?;
    write_atomic(path, &json)
}

/// The text added to the agent's instructions in `project_path`: the enabled rules for every project, then
/// that project's own. `None` when there is nothing to add.
pub fn instructions_for(file: &RulesFile, project_path: &str) -> Option<String> {
    let applies = |rule: &&Rule| {
        rule.enabled
            && rule
                .project_path
                .as_deref()
                .is_none_or(|path| path == project_path)
    };
    let (global, local): (Vec<&Rule>, Vec<&Rule>) = file
        .rules
        .iter()
        .filter(applies)
        .partition(|rule| rule.project_path.is_none());
    let sections: Vec<String> = global
        .into_iter()
        .chain(local)
        .map(|rule| format!("## {}\n\n{}", rule.title.trim(), rule.body.trim()))
        .collect();
    (!sections.is_empty()).then(|| {
        format!(
            "# Rules from the user\n\nFollow these rules in this project.\n\n{}",
            sections.join("\n\n")
        )
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn rule(title: &str, enabled: bool, project_path: Option<&str>) -> Rule {
        Rule {
            id: title.into(),
            title: title.into(),
            body: format!("{title} body"),
            enabled,
            project_path: project_path.map(str::to_owned),
        }
    }

    #[test]
    fn rules_round_trip_and_a_missing_file_is_none() {
        let dir = tempfile::tempdir().unwrap();
        let path = dir.path().join("rules.json");
        assert_eq!(read_rules(&path).unwrap(), None);
        let file = RulesFile {
            version: FORMAT_VERSION,
            rules: vec![rule("a", true, None)],
        };
        write_rules(&path, &file).unwrap();
        assert_eq!(read_rules(&path).unwrap(), Some(file));
    }

    #[test]
    fn only_enabled_rules_of_the_project_apply_general_ones_first() {
        let file = RulesFile {
            version: FORMAT_VERSION,
            rules: vec![
                rule("local", true, Some("/a")),
                rule("other", true, Some("/b")),
                rule("off", false, None),
                rule("general", true, None),
            ],
        };
        let text = instructions_for(&file, "/a").unwrap();
        assert!(text.find("general body").unwrap() < text.find("local body").unwrap());
        assert!(!text.contains("other body") && !text.contains("off body"));
        let nothing = RulesFile {
            version: FORMAT_VERSION,
            rules: vec![rule("off", false, None)],
        };
        assert_eq!(instructions_for(&nothing, "/a"), None);
    }
}
