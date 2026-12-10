//! The wire format of the Language Server Protocol: a `Content-Length` header, a blank line, then the JSON.
//! baddy moves whole messages; the JSON itself is read and written by the webview.

use std::io;

use tokio::io::{AsyncBufRead, AsyncBufReadExt, AsyncReadExt};

/// The biggest message accepted from a server (symbol lists of large projects can be several MB).
const MAX_MESSAGE_BYTES: usize = 64 * 1024 * 1024;

/// A message with its header, ready to write to the server.
pub fn encode(message: &str) -> Vec<u8> {
    let mut bytes = format!("Content-Length: {}\r\n\r\n", message.len()).into_bytes();
    bytes.extend_from_slice(message.as_bytes());
    bytes
}

/// Reads the next message; `None` when the stream ended cleanly between messages.
pub async fn read_message<R: AsyncBufRead + Unpin>(reader: &mut R) -> io::Result<Option<String>> {
    let mut length: Option<usize> = None;
    let mut line = String::new();
    loop {
        line.clear();
        if reader.read_line(&mut line).await? == 0 {
            return if length.is_none() {
                Ok(None)
            } else {
                Err(io::ErrorKind::UnexpectedEof.into())
            };
        }
        let header = line.trim_end();
        if header.is_empty() {
            break;
        }
        if let Some((name, value)) = header.split_once(':')
            && name.eq_ignore_ascii_case("content-length")
        {
            length = value.trim().parse().ok();
        }
    }
    let length =
        length.ok_or_else(|| io::Error::new(io::ErrorKind::InvalidData, "no Content-Length"))?;
    if length > MAX_MESSAGE_BYTES {
        return Err(io::Error::new(
            io::ErrorKind::InvalidData,
            "message too large",
        ));
    }
    let mut body = vec![0; length];
    reader.read_exact(&mut body).await?;
    String::from_utf8(body)
        .map(Some)
        .map_err(|error| io::Error::new(io::ErrorKind::InvalidData, error))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[tokio::test]
    async fn messages_survive_a_round_trip_with_multibyte_text() {
        let mut stream = Vec::new();
        for text in [r#"{"a":1}"#, r#"{"s":"héllo ✓"}"#] {
            stream.extend(encode(text));
        }
        let mut reader = tokio::io::BufReader::new(stream.as_slice());
        assert_eq!(
            read_message(&mut reader).await.unwrap().as_deref(),
            Some(r#"{"a":1}"#)
        );
        assert_eq!(
            read_message(&mut reader).await.unwrap().as_deref(),
            Some(r#"{"s":"héllo ✓"}"#)
        );
        assert_eq!(read_message(&mut reader).await.unwrap(), None);
    }

    #[tokio::test]
    async fn other_headers_are_ignored_and_a_cut_message_is_an_error() {
        let ok = b"Content-Type: x\r\ncontent-length: 2\r\n\r\n{}";
        assert_eq!(
            read_message(&mut tokio::io::BufReader::new(&ok[..]))
                .await
                .unwrap()
                .as_deref(),
            Some("{}")
        );
        let cut = b"Content-Length: 10\r\n\r\n{}";
        assert!(
            read_message(&mut tokio::io::BufReader::new(&cut[..]))
                .await
                .is_err()
        );
        let none = b"X: 1\r\n\r\n{}";
        assert!(
            read_message(&mut tokio::io::BufReader::new(&none[..]))
                .await
                .is_err()
        );
    }
}
