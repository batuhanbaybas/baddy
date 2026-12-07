---
paths:
  - "src-tauri/**"
---

# Tauri / Rust kuralları

## Command'ler
- Command'ler `src-tauri/src/commands/<alan>.rs` içinde (fs.rs, git.rs, review.rs). `lib.rs` sadece kayıt yapar.
- Her command `Result<T, AppError>` döner. `unwrap()` / `expect()` command yolunda yasak (sadece `run()` içindeki builder'da kabul).
- Uzun süren işler (büyük diff, dosya tarama) `async` command olsun; UI thread'i bloklama.
- Parametre ve dönüş tipleri `#[derive(Serialize, Deserialize)]` + `#[serde(rename_all = "camelCase")]` — TS tarafı camelCase bekler.

## Hata tipi
- Tek bir `AppError` enum'u (`src-tauri/src/error.rs`), `thiserror` ile. `Serialize` implementasyonu `{ kind, message }` üretir.
- `io::Error`, `git2::Error` vb. için `From` implementasyonları ekle; `?` ile yay.

## Güvenlik ve dosya sistemi
- Her dosya yolu **açık workspace kökü içinde** olmalı. Command'lerde yolu canonicalize edip kökün altında olduğunu doğrula (path traversal engeli).
- Kullanıcı dosyasına yazma sadece açık "kaydet" aksiyonuyla. Yazmadan önce diskteki içerik değişmiş mi kontrol et (mtime/hash) — agent arkada dosyayı değiştirmiş olabilir.
- Yeni plugin veya izin eklerken `src-tauri/capabilities/default.json` güncelle; en dar izni ver. `fs:default` gibi geniş izinler yerine kendi command'lerini tercih et.
- `tauri.conf.json` içindeki `csp: null` geliştirme içindir; release öncesi gerçek CSP tanımlanmalı.

## Git
- Git işlemleri için `git2` crate'i (shell'den `git` çağırma). Sadece okuma: status, diff, blob okuma. Commit/push/reset gibi yazan işlemleri ekleme; önce sor.

## Kalite
- Değişiklik sonrası `cargo check`; mümkünse `cargo clippy -- -D warnings`.
- Saf mantık (diff parse, anchor eşleştirme) command'den ayrı modülde tut ve `#[cfg(test)]` ile test et.
