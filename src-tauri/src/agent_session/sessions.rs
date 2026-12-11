//! The conversations of every workspace: one long-lived session task per workspace, and what the commands can do
//! with it (send a turn, answer a permission request, cancel, reset).

use std::collections::HashMap;
use std::path::PathBuf;
use std::sync::atomic::{AtomicBool, AtomicU64, Ordering};
use std::sync::{Arc, Mutex};

use tokio::sync::{Notify, mpsc, oneshot};

use super::events::{AgentEvent, EventSink, Turn, TurnResult};
use super::run::run_session;
use crate::acp::LaunchSpec;
use crate::error::{AppError, AppResult};

/// State shared between the session task and the commands that answer or cancel.
#[derive(Default)]
pub(super) struct Shared {
    pub(super) sink: Mutex<Option<EventSink>>,
    /// Permission requests waiting for the user; the answer is the chosen option id, `None` = cancelled.
    pub(super) pending: Mutex<HashMap<String, oneshot::Sender<Option<String>>>>,
    pub(super) next_request: AtomicU64,
    pub(super) cancel: Notify,
    pub(super) turn_active: AtomicBool,
}

impl Shared {
    pub(super) fn emit(&self, event: AgentEvent) -> bool {
        let sink = self.sink.lock().ok().and_then(|guard| guard.clone());
        sink.is_some_and(|sink| {
            sink(event);
            true
        })
    }

    pub(super) fn cancel_pending(&self) {
        if let Ok(mut pending) = self.pending.lock() {
            for (_, answer) in pending.drain() {
                let _ = answer.send(None);
            }
        }
    }
}

pub(super) struct Command {
    pub(super) turn: Turn,
    pub(super) sink: EventSink,
    pub(super) reply: oneshot::Sender<AppResult<TurnResult>>,
}

struct SessionHandle {
    agent_id: String,
    project_path: PathBuf,
    commands: mpsc::Sender<Command>,
    shared: Arc<Shared>,
}

/// The conversations of every workspace, by workspace id.
/// How to start the agent with a given id; `None` for an agent that is not known.
pub type Launcher = Box<dyn Fn(&str) -> Option<LaunchSpec> + Send + Sync>;

pub struct AgentSessions {
    launcher: Launcher,
    sessions: Mutex<HashMap<String, SessionHandle>>,
}

impl AgentSessions {
    pub fn new(launcher: impl Fn(&str) -> Option<LaunchSpec> + Send + Sync + 'static) -> Self {
        Self {
            launcher: Box::new(launcher),
            sessions: Mutex::new(HashMap::new()),
        }
    }

    fn lock(&self) -> AppResult<std::sync::MutexGuard<'_, HashMap<String, SessionHandle>>> {
        self.sessions
            .lock()
            .map_err(|_| AppError::Internal("agent sessions lock poisoned".into()))
    }

    fn handle_for(
        &self,
        workspace_id: &str,
        agent_id: &str,
        project_path: &PathBuf,
    ) -> AppResult<(mpsc::Sender<Command>, Arc<Shared>)> {
        let mut sessions = self.lock()?;
        if let Some(handle) = sessions.get(workspace_id)
            && handle.project_path == *project_path
            && handle.agent_id == agent_id
            && !handle.commands.is_closed()
        {
            return Ok((handle.commands.clone(), handle.shared.clone()));
        }
        let launch = (self.launcher)(agent_id)
            .ok_or_else(|| AppError::NotFound(format!("agent '{agent_id}'")))?;
        // A new workspace, another agent or project folder, or a finished session: start a fresh one. The old handle is
        // dropped here, which ends its task and stops its agent process.
        let shared = Arc::new(Shared::default());
        let (commands, receiver) = mpsc::channel(8);
        tokio::spawn(run_session(
            launch,
            project_path.clone(),
            shared.clone(),
            receiver,
        ));
        sessions.insert(
            workspace_id.to_owned(),
            SessionHandle {
                agent_id: agent_id.to_owned(),
                project_path: project_path.clone(),
                commands: commands.clone(),
                shared: shared.clone(),
            },
        );
        Ok((commands, shared))
    }

    /// Sends one message and waits for the turn to end, streaming events to `sink` meanwhile.
    pub async fn send(
        &self,
        workspace_id: &str,
        project_path: PathBuf,
        turn: Turn,
        sink: EventSink,
    ) -> AppResult<TurnResult> {
        let (commands, shared) = self.handle_for(workspace_id, &turn.agent_id, &project_path)?;
        let (reply, answer) = oneshot::channel();
        commands
            .send(Command { turn, sink, reply })
            .await
            .map_err(|_| AppError::Internal("the agent stopped; send the message again".into()))?;
        let result = answer
            .await
            .unwrap_or_else(|_| Err(AppError::Internal("the agent stopped unexpectedly".into())));
        if result.is_err() {
            // The session is over (it failed to start or died); the next message starts a new one.
            self.forget(workspace_id, &shared);
        }
        result
    }

    fn forget(&self, workspace_id: &str, shared: &Arc<Shared>) {
        if let Ok(mut sessions) = self.sessions.lock()
            && sessions
                .get(workspace_id)
                .is_some_and(|handle| Arc::ptr_eq(&handle.shared, shared))
        {
            sessions.remove(workspace_id);
        }
    }

    /// The user's answer to a permission request: the chosen option, or `None` to refuse the whole thing.
    pub fn answer_permission(
        &self,
        workspace_id: &str,
        request_id: &str,
        option_id: Option<String>,
    ) -> AppResult<()> {
        let shared = self
            .lock()?
            .get(workspace_id)
            .map(|handle| handle.shared.clone());
        let answer = shared
            .and_then(|shared| {
                shared
                    .pending
                    .lock()
                    .ok()
                    .and_then(|mut pending| pending.remove(request_id))
            })
            .ok_or_else(|| AppError::NotFound(format!("permission request '{request_id}'")))?;
        let _ = answer.send(option_id);
        Ok(())
    }

    /// Asks the agent to stop the turn that is running; no effect when none is.
    pub fn cancel(&self, workspace_id: &str) -> AppResult<()> {
        if let Some(handle) = self.lock()?.get(workspace_id)
            && handle.shared.turn_active.load(Ordering::SeqCst)
        {
            handle.shared.cancel.notify_one();
        }
        Ok(())
    }

    /// Ends the workspace's conversation: the agent stops and the next message starts from scratch.
    pub fn reset(&self, workspace_id: &str) -> AppResult<()> {
        if let Some(handle) = self.lock()?.remove(workspace_id) {
            handle.shared.cancel_pending();
        }
        Ok(())
    }
}
