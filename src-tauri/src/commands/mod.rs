//! Tauri command'leri alana göre modüllere ayrılır (fs.rs, git.rs, review.rs...).
//! Her command `AppResult<T>` döner ve `lib.rs` içinde `generate_handler!`'a kaydedilir.
//! Yeni command eklemek için: `.claude/skills/add-tauri-command`.
