//! What a shell printed, kept so a terminal can be shown again: the panel's view goes away when the user leaves the
//! workbench (Settings, Agents...), but the shell keeps running, and coming back replays what it printed meanwhile.

use std::sync::Mutex;

/// How much output is kept per shell (bytes); older text is dropped first.
const MAX_HISTORY: usize = 256 * 1024;

type OnText = Box<dyn Fn(String) + Send>;
type OnExit = Box<dyn Fn() + Send>;

struct Sink {
    on_text: OnText,
    on_exit: OnExit,
}

#[derive(Default)]
struct Inner {
    history: String,
    exited: bool,
    sink: Option<Sink>,
}

/// The output of one shell and the view (if any) currently showing it.
#[derive(Default)]
pub(super) struct Output {
    inner: Mutex<Inner>,
}

impl Output {
    /// The shell printed `text`: keep it and pass it to the view that is showing the terminal.
    pub fn push(&self, text: String) {
        let mut inner = self.lock();
        inner.history.push_str(&text);
        trim_front(&mut inner.history, MAX_HISTORY);
        if let Some(sink) = &inner.sink {
            (sink.on_text)(text);
        }
    }

    /// The shell ended.
    pub fn finish(&self) {
        let mut inner = self.lock();
        inner.exited = true;
        if let Some(sink) = &inner.sink {
            (sink.on_exit)();
        }
    }

    /// A view starts showing this shell: it first gets everything kept so far (and the end, if the shell already
    /// ended), then whatever comes next. Replacing the view of an earlier attach is fine.
    pub fn attach(
        &self,
        on_text: impl Fn(String) + Send + 'static,
        on_exit: impl Fn() + Send + 'static,
    ) {
        let mut inner = self.lock();
        if !inner.history.is_empty() {
            on_text(inner.history.clone());
        }
        if inner.exited {
            on_exit();
        }
        inner.sink = Some(Sink {
            on_text: Box::new(on_text),
            on_exit: Box::new(on_exit),
        });
    }

    /// The view went away; the shell keeps running and its output keeps being kept.
    pub fn detach(&self) {
        self.lock().sink = None;
    }

    fn lock(&self) -> std::sync::MutexGuard<'_, Inner> {
        // A poisoned lock only means a view callback panicked; the kept text is still fine.
        self.inner
            .lock()
            .unwrap_or_else(std::sync::PoisonError::into_inner)
    }
}

/// Drops the oldest text so at most `max` bytes remain, never cutting a character in half.
fn trim_front(text: &mut String, max: usize) {
    if text.len() <= max {
        return;
    }
    let mut cut = text.len() - max;
    while !text.is_char_boundary(cut) {
        cut += 1;
    }
    text.drain(..cut);
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::sync::{Arc, Mutex};

    fn collector() -> (Arc<Mutex<Vec<String>>>, impl Fn(String) + Send + 'static) {
        let seen = Arc::new(Mutex::new(Vec::new()));
        let sink = Arc::clone(&seen);
        (seen, move |text| sink.lock().unwrap().push(text))
    }

    #[test]
    fn replays_what_was_printed_while_nothing_was_attached() {
        let output = Output::default();
        output.push("one ".to_string());
        output.push("two".to_string());
        let (seen, on_text) = collector();
        output.attach(on_text, || {});
        output.push(" three".to_string());
        assert_eq!(*seen.lock().unwrap(), vec!["one two", " three"]);
    }

    #[test]
    fn stops_sending_after_detach_but_keeps_the_text() {
        let output = Output::default();
        let (seen, on_text) = collector();
        output.attach(on_text, || {});
        output.detach();
        output.push("later".to_string());
        assert!(seen.lock().unwrap().is_empty());
        let (again, on_text) = collector();
        output.attach(on_text, || {});
        assert_eq!(*again.lock().unwrap(), vec!["later"]);
    }

    #[test]
    fn tells_a_late_view_that_the_shell_ended() {
        let output = Output::default();
        output.finish();
        let ended = Arc::new(Mutex::new(false));
        let flag = Arc::clone(&ended);
        output.attach(|_| {}, move || *flag.lock().unwrap() = true);
        assert!(*ended.lock().unwrap());
    }

    #[test]
    fn trims_the_oldest_text_on_a_character_boundary() {
        let mut text = "aéé".to_string();
        trim_front(&mut text, 3);
        assert_eq!(text, "é");
    }
}
