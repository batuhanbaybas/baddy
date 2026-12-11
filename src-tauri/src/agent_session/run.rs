//! The task behind one session: starts the agent, opens the session and serves turns over ACP.

use std::path::PathBuf;
use std::pin::pin;
use std::sync::atomic::Ordering;
use std::sync::{Arc, Mutex};

use agent_client_protocol::schema::ProtocolVersion;
use agent_client_protocol::v1::ConnectionTo;
use agent_client_protocol::v1::schema::{
    CancelNotification, ContentBlock, InitializeRequest, NewSessionRequest, PromptRequest,
    RequestPermissionOutcome, RequestPermissionRequest, RequestPermissionResponse,
    SelectedPermissionOutcome, SessionConfigOptionValue, SessionId, SessionNotification,
    SetSessionConfigOptionRequest, SetSessionModeRequest, TextContent,
};
use agent_client_protocol::{Agent, Client};
use tokio::sync::{mpsc, oneshot};

use super::events::{AgentEvent, PermissionChoice, TurnResult};
use super::mapping::{map_update, option_kind, stop_reason};
use super::model_choice::model_choice;
use super::sessions::{Command, Shared};
use crate::acp::{LaunchSpec, agent_for};
use crate::error::{AppError, AppResult};

fn failure(error: &agent_client_protocol::Error) -> AppError {
    AppError::Internal(format!("the agent reported an error: {error}"))
}

/// The task behind one session: starts the agent, opens the session, then serves turns until the handle is dropped.
pub(super) async fn run_session(
    launch: LaunchSpec,
    cwd: PathBuf,
    shared: Arc<Shared>,
    commands: mpsc::Receiver<Command>,
) {
    let commands = Arc::new(tokio::sync::Mutex::new(commands));
    let for_loop = commands.clone();
    let for_notifications = shared.clone();
    let for_permissions = shared.clone();
    let for_turns = shared.clone();
    let setup_failed = Arc::new(Mutex::new(None::<AppError>));
    let report = setup_failed.clone();

    let outcome = Client
        .v1()
        .on_receive_notification(
            async move |notification: SessionNotification, _cx| {
                if let Some(event) = map_update(&notification.update) {
                    for_notifications.emit(event);
                }
                Ok(())
            },
            agent_client_protocol::on_receive_notification!(),
        )
        .on_receive_request(
            async move |request: RequestPermissionRequest, responder, cx| {
                let shared = for_permissions.clone();
                let id = format!("perm-{}", shared.next_request.fetch_add(1, Ordering::SeqCst));
                let (answer, wait) = oneshot::channel();
                if let Ok(mut pending) = shared.pending.lock() {
                    pending.insert(id.clone(), answer);
                }
                let asked = shared.emit(AgentEvent::Permission {
                    request_id: id.clone(),
                    tool_call_id: request.tool_call.tool_call_id.0.to_string(),
                    title: request.tool_call.fields.title.clone(),
                    options: request
                        .options
                        .iter()
                        .map(|option| PermissionChoice {
                            option_id: option.option_id.0.to_string(),
                            name: option.name.clone(),
                            kind: option_kind(option.kind).into(),
                        })
                        .collect(),
                });
                if !asked {
                    // Nobody is listening (no turn is running): refuse rather than wait forever.
                    if let Ok(mut pending) = shared.pending.lock() {
                        pending.remove(&id);
                    }
                    return responder.respond(RequestPermissionResponse::new(RequestPermissionOutcome::Cancelled));
                }
                // The user may take minutes: wait outside the dispatch loop, which must keep running.
                cx.spawn(async move {
                    let chosen = wait.await.ok().flatten();
                    let outcome = match chosen {
                        // Only an option the agent offered can be chosen.
                        Some(option_id) if request.options.iter().any(|option| option.option_id.0.as_ref() == option_id) => {
                            RequestPermissionOutcome::Selected(SelectedPermissionOutcome::new(option_id))
                        }
                        _ => RequestPermissionOutcome::Cancelled,
                    };
                    responder.respond(RequestPermissionResponse::new(outcome))
                })
            },
            agent_client_protocol::on_receive_request!(),
        )
        .connect_with(agent_for(&launch), |connection: ConnectionTo<Agent>| async move {
            let shared = for_turns;
            let mut commands = for_loop.lock().await;
            // baddy offers the agent no file-system or terminal capability: the agent edits files with its own
            // tools, each one gated by a permission request the user answers.
            let setup = async {
                connection
                    .send_request(InitializeRequest::new(ProtocolVersion::V1))
                    .block_task()
                    .await
                    .map_err(|error| failure(&error))?;
                connection
                    .send_request(NewSessionRequest::new(cwd.clone()))
                    .block_task()
                    .await
                    .map_err(|error| failure(&error))
            };
            let session = match setup.await {
                Ok(session) => session,
                Err(error) => {
                    if let Ok(mut slot) = report.lock() {
                        *slot = Some(error);
                    }
                    // Answer the message that started this session, then end it.
                    if let Some(command) = commands.recv().await {
                        let message = report.lock().ok().and_then(|mut slot| slot.take());
                        let _ = command.reply.send(Err(message.unwrap_or_else(|| AppError::Internal("the agent did not start".into()))));
                    }
                    return Ok(());
                }
            };
            let session_id: SessionId = session.session_id.clone();
            let mut applied_mode: Option<String> = None;
            let mut applied_model: Option<String> = None;

            while let Some(command) = commands.recv().await {
                *shared.sink.lock().map_err(|_| agent_client_protocol::Error::internal_error())? = Some(command.sink.clone());
                shared.turn_active.store(true, Ordering::SeqCst);
                let result: AppResult<TurnResult> = async {
                    if applied_mode.as_deref() != Some(command.turn.mode_id.as_str()) {
                        // Modes belong to each agent: one that lists its modes is only asked for one it has, and
                        // one that lists none keeps its own (a refusal to switch is not an error).
                        let request = SetSessionModeRequest::new(session_id.clone(), command.turn.mode_id.clone());
                        match session.modes.as_ref() {
                            Some(state) if state.available_modes.iter().any(|mode| mode.id.0.as_ref() == command.turn.mode_id) => {
                                connection.send_request(request).block_task().await.map_err(|error| failure(&error))?;
                            }
                            Some(_) => {}
                            None => {
                                let _ = connection.send_request(request).block_task().await;
                            }
                        }
                        applied_mode = Some(command.turn.mode_id.clone());
                    }
                    if applied_model.as_deref() != Some(command.turn.model_id.as_str()) {
                        // Models are optional: an agent without a matching choice keeps its own default.
                        if let Some((config_id, value)) = session
                            .config_options
                            .as_deref()
                            .and_then(|options| model_choice(options, &command.turn.model_id))
                        {
                            connection
                                .send_request(SetSessionConfigOptionRequest::new(
                                    session_id.clone(),
                                    config_id,
                                    SessionConfigOptionValue::value_id(value),
                                ))
                                .block_task()
                                .await
                                .map_err(|error| failure(&error))?;
                        }
                        applied_model = Some(command.turn.model_id.clone());
                    }
                    let prompt = connection
                        .send_request(PromptRequest::new(
                            session_id.clone(),
                            vec![ContentBlock::Text(TextContent::new(command.turn.text.clone()))],
                        ))
                        .block_task();
                    let mut prompt = pin!(prompt);
                    let response = loop {
                        tokio::select! {
                            response = &mut prompt => break response,
                            () = shared.cancel.notified() => {
                                // Refuse what the agent is waiting on, then ask it to stop; it still answers the prompt.
                                shared.cancel_pending();
                                connection
                                    .send_notification(CancelNotification::new(session_id.clone()))
                                    .map_err(|error| failure(&error))?;
                            }
                        }
                    };
                    let response = response.map_err(|error| failure(&error))?;
                    Ok(TurnResult { stop_reason: stop_reason(response.stop_reason).into() })
                }
                .await;
                shared.turn_active.store(false, Ordering::SeqCst);
                shared.cancel_pending();
                if let Ok(mut sink) = shared.sink.lock() {
                    *sink = None;
                }
                let failed = result.is_err();
                let _ = command.reply.send(result);
                if failed {
                    break;
                }
            }
            Ok(())
        })
        .await;

    if let Err(error) = outcome {
        // The agent process ended or the connection broke: tell whoever is still waiting.
        let message = setup_failed
            .lock()
            .ok()
            .and_then(|mut slot| slot.take())
            .unwrap_or_else(|| AppError::Internal(format!("the agent stopped: {error}")));
        if let Some(command) = commands.lock().await.recv().await {
            let _ = command.reply.send(Err(message));
        }
    }
}
