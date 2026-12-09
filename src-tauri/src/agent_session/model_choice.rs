//! Picks the agent's own value for a model alias the user chose ("opus" → "claude-opus-4").

use agent_client_protocol::v1::schema::{
    SessionConfigKind, SessionConfigOptionCategory, SessionConfigSelectOptions,
};

/// The value of the model option that matches `model_id` (an alias such as `opus`), if the agent has one.
pub(super) fn model_choice(
    options: &[agent_client_protocol::v1::schema::SessionConfigOption],
    model_id: &str,
) -> Option<(String, String)> {
    let wanted = model_id.to_lowercase();
    let option = options
        .iter()
        .find(|option| option.category == Some(SessionConfigOptionCategory::Model))?;
    let SessionConfigKind::Select(select) = &option.kind else {
        return None;
    };
    let choices: Vec<_> = match &select.options {
        SessionConfigSelectOptions::Ungrouped(list) => list.iter().collect(),
        SessionConfigSelectOptions::Grouped(groups) => groups
            .iter()
            .flat_map(|group| group.options.iter())
            .collect(),
        _ => return None,
    };
    let exact = choices
        .iter()
        .find(|choice| choice.value.0.to_lowercase() == wanted);
    let partial = choices.iter().find(|choice| {
        choice.value.0.to_lowercase().contains(&wanted)
            || choice.name.to_lowercase().contains(&wanted)
    });
    exact
        .or(partial)
        .map(|choice| (option.id.0.to_string(), choice.value.0.to_string()))
}

#[cfg(test)]
mod tests {
    use agent_client_protocol::v1::schema::SessionConfigOptionCategory;

    use super::*;

    #[test]
    fn model_choice_matches_an_alias_by_value_or_name() {
        use agent_client_protocol::v1::schema::{SessionConfigOption, SessionConfigSelectOption};
        let option = SessionConfigOption::select(
            "model",
            "Model",
            "default",
            vec![
                SessionConfigSelectOption::new("default", "Default"),
                SessionConfigSelectOption::new("claude-opus-4", "Claude Opus"),
            ],
        )
        .category(SessionConfigOptionCategory::Model);
        assert_eq!(
            model_choice(std::slice::from_ref(&option), "opus"),
            Some(("model".into(), "claude-opus-4".into()))
        );
        assert_eq!(
            model_choice(std::slice::from_ref(&option), "default"),
            Some(("model".into(), "default".into()))
        );
        assert_eq!(model_choice(std::slice::from_ref(&option), "haiku"), None);
        assert_eq!(model_choice(&[], "opus"), None);
    }
}
