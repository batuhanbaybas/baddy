---
name: add-tauri-command
description: Yeni bir Tauri command'i uçtan uca ekler — Rust fonksiyonu, hata tipi, handler kaydı, capability, TS tipi ve tipli invoke wrapper'ı. Frontend'in Rust'tan veri istemesi veya diske/git'e erişmesi gerektiğinde kullan.
---

# Tauri command ekleme

Bir command'i yarım bırakma: aşağıdaki adımların hepsi tek değişiklikte yapılır.

## 1. Rust fonksiyonu
`src-tauri/src/commands/<alan>.rs` (yoksa oluştur ve `commands/mod.rs`'e `pub mod <alan>;` ekle):

```rust
use crate::error::AppError;
use serde::{Deserialize, Serialize};

#[derive(Serialize)]
#[serde(rename_all = "camelCase")]
pub struct FileContent {
    pub path: String,
    pub text: String,
    pub hash: String,
}

#[tauri::command]
pub async fn read_file(state: tauri::State<'_, crate::AppState>, path: String) -> Result<FileContent, AppError> {
    let abs = crate::workspace::resolve_in_workspace(&state, &path)?; // path traversal kontrolü
    // ...
}
```

Kontrol listesi:
- `Result<T, AppError>` dönüyor, `unwrap` yok.
- Dosya yolu alıyorsa workspace kökü içinde olduğu doğrulanıyor.
- Uzun iş ise `async`.
- Struct'larda `#[serde(rename_all = "camelCase")]`.

## 2. Kayıt
`src-tauri/src/lib.rs` → `tauri::generate_handler![..., commands::<alan>::read_file]`.

Yeni bir plugin kullanıldıysa `src-tauri/capabilities/default.json`'a en dar izni ekle.

## 3. TS tipi
Dönüş/parametre tiplerini `src/shared/types/` altına, Rust struct'ıyla birebir aynı alanlarla (camelCase) ekle.

## 4. Tipli wrapper
Command'i kullanan feature'ın `api/` klasörüne: `src/features/<feature>/api/<isim>.ts`. Ortak `invoke` çekirdeği `src/lib/tauri/invoke.ts` içinde — hata dönüşümünü tekrar yazma, onu kullan:

```ts
// src/lib/tauri/invoke.ts (bir kez yazılır)
import { invoke } from "@tauri-apps/api/core";
import { toAppError } from "./error";

export async function call<T>(cmd: string, args?: Record<string, unknown>): Promise<T> {
  try {
    return await invoke<T>(cmd, args);
  } catch (e: unknown) {
    throw toAppError(e);
  }
}
```

```ts
// src/features/workspace/api/readFile.ts
import { call } from "@/lib/tauri/invoke";
import type { FileContent } from "@/shared/types";

export function readFile(path: string): Promise<FileContent> {
  return call<FileContent>("read_file", { path });
}
```

Feature dışında gerekiyorsa feature'ın `index.ts`'inden export et.

Not: invoke argüman anahtarları camelCase'dir (Tauri, Rust'taki snake_case parametreleri otomatik çevirir).

## 5. Doğrula
```bash
cd src-tauri && cargo check
yarn typecheck
```
Saf mantık eklendiyse Rust testi yaz (`cargo test`).
