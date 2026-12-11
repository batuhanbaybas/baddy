use super::*;
use std::sync::mpsc;
use std::time::Duration;

#[test]
fn accepts_only_plain_ids() {
    assert!(valid_terminal_id("ws-1_a"));
    assert!(!valid_terminal_id(""));
    assert!(!valid_terminal_id("../x"));
}

#[test]
fn refuses_input_for_an_unknown_terminal() {
    assert!(TerminalSessions::default().write("nope", "ls\n").is_err());
}

#[cfg(unix)]
fn show(sessions: &TerminalSessions, dir: &Path) -> (mpsc::Receiver<String>, mpsc::Receiver<()>) {
    let (text_tx, text_rx) = mpsc::channel();
    let (exit_tx, exit_rx) = mpsc::channel();
    sessions
        .open(
            "t",
            dir,
            80,
            24,
            move |text| {
                let _ = text_tx.send(text);
            },
            move || {
                let _ = exit_tx.send(());
            },
        )
        .unwrap();
    (text_rx, exit_rx)
}

#[cfg(unix)]
#[test]
fn runs_a_command_in_the_folder_and_reports_its_exit() {
    let dir = tempfile::tempdir().unwrap();
    let sessions = TerminalSessions::default();
    let (text_rx, exit_rx) = show(&sessions, dir.path());
    sessions.write("t", "pwd; exit\n").unwrap();
    exit_rx
        .recv_timeout(Duration::from_secs(10))
        .expect("the shell ends");
    let printed: String = text_rx.try_iter().collect();
    let folder = dir
        .path()
        .file_name()
        .unwrap()
        .to_string_lossy()
        .to_string();
    assert!(printed.contains(&folder), "output was: {printed}");
}

#[cfg(unix)]
#[test]
fn keeps_the_shell_while_detached_and_replays_its_output_when_shown_again() {
    let dir = tempfile::tempdir().unwrap();
    let sessions = TerminalSessions::default();
    let (_first, _) = show(&sessions, dir.path());
    sessions.detach("t");
    sessions
        .write("t", "echo still-here-$((20+22)); exit\n")
        .unwrap();
    // The shell ends while nothing is showing it.
    std::thread::sleep(Duration::from_secs(2));
    let (text_rx, exit_rx) = show(&sessions, dir.path());
    exit_rx
        .recv_timeout(Duration::from_secs(10))
        .expect("the end is replayed");
    let printed: String = text_rx.try_iter().collect();
    assert!(printed.contains("still-here-42"), "output was: {printed}");
}

#[cfg(unix)]
#[test]
fn close_stops_the_shell_so_the_next_open_starts_a_new_one() {
    let dir = tempfile::tempdir().unwrap();
    let sessions = TerminalSessions::default();
    let (_text, _exit) = show(&sessions, dir.path());
    sessions.close("t");
    assert!(sessions.write("t", "ls\n").is_err());
}
