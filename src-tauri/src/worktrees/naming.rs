//! Folder and branch names for a workspace.

/// Prefix of every branch baddy creates, so they are easy to recognize in `git branch`.
pub const BRANCH_PREFIX: &str = "baddy/";

/// A folder and branch name made from a workspace name: lowercase ASCII letters, digits and single
/// dashes, at most 40 characters; `workspace` when nothing usable is left.
pub fn slug(name: &str) -> String {
    let mut slug = String::new();
    for character in name.chars().flat_map(char::to_lowercase) {
        let ascii = match character {
            'a'..='z' | '0'..='9' => Some(character),
            'à' | 'á' | 'â' | 'ã' | 'ä' | 'å' => Some('a'),
            'ç' => Some('c'),
            'è' | 'é' | 'ê' | 'ë' => Some('e'),
            'ğ' => Some('g'),
            'ı' | 'ì' | 'í' | 'î' | 'ï' => Some('i'),
            'ñ' => Some('n'),
            'ò' | 'ó' | 'ô' | 'õ' | 'ö' | 'ø' => Some('o'),
            'ş' => Some('s'),
            'ù' | 'ú' | 'û' | 'ü' => Some('u'),
            _ => None,
        };
        match ascii {
            Some(letter) => slug.push(letter),
            None if !slug.is_empty() && !slug.ends_with('-') => slug.push('-'),
            None => {}
        }
        if slug.len() >= 40 {
            break;
        }
    }
    let slug = slug.trim_end_matches('-');
    if slug.is_empty() {
        "workspace".to_owned()
    } else {
        slug.to_owned()
    }
}

/// The `n`-th candidate name: `lisbon`, `lisbon-2`, `lisbon-3`…
pub(super) fn candidate(base: &str, n: usize) -> String {
    if n == 1 {
        base.to_owned()
    } else {
        format!("{base}-{n}")
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn slugs_are_safe_folder_and_branch_names() {
        assert_eq!(slug("Lisbon"), "lisbon");
        assert_eq!(slug("  Fix the   login page! "), "fix-the-login-page");
        assert_eq!(slug("Çalışma ağacı"), "calisma-agaci");
        assert_eq!(slug("../../etc"), "etc");
        assert_eq!(slug("???"), "workspace");
        assert!(slug(&"a".repeat(100)).len() <= 40);
    }
}
