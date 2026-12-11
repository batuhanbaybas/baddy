//! Turns the shell's raw output into text without cutting a multi-byte character in half.

/// Collects bytes and hands out the text that is complete so far; a character split across two reads waits for
/// the rest of its bytes. Bytes that are not UTF-8 at all become the replacement character.
#[derive(Default)]
pub struct Utf8Chunker {
    pending: Vec<u8>,
}

impl Utf8Chunker {
    pub fn push(&mut self, bytes: &[u8]) -> String {
        let mut rest = std::mem::take(&mut self.pending);
        rest.extend_from_slice(bytes);
        let mut text = String::new();
        loop {
            match std::str::from_utf8(&rest) {
                Ok(valid) => {
                    text.push_str(valid);
                    break;
                }
                Err(error) => {
                    let good = error.valid_up_to();
                    text.push_str(&String::from_utf8_lossy(&rest[..good]));
                    match error.error_len() {
                        // An unfinished character at the end: keep it for the next read.
                        None => {
                            self.pending = rest[good..].to_vec();
                            break;
                        }
                        Some(bad) => {
                            text.push('\u{FFFD}');
                            rest = rest[good + bad..].to_vec();
                        }
                    }
                }
            }
        }
        text
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn passes_plain_text_through() {
        assert_eq!(Utf8Chunker::default().push(b"hello"), "hello");
    }

    #[test]
    fn waits_for_the_rest_of_a_split_character() {
        let bytes = "é".as_bytes();
        let mut chunker = Utf8Chunker::default();
        assert_eq!(chunker.push(&bytes[..1]), "");
        assert_eq!(chunker.push(&bytes[1..]), "é");
    }

    #[test]
    fn replaces_bytes_that_are_not_text() {
        assert_eq!(
            Utf8Chunker::default().push(&[b'a', 0xFF, b'b']),
            "a\u{FFFD}b"
        );
    }
}
