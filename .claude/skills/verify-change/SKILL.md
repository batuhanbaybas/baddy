---
name: verify-change
description: Bir değişikliği bitti saymadan önce tip kontrolü, Rust derleme/lint, testler ve gerekirse uygulamayı açıp görsel kontrol yapar. Bir özellik veya düzeltme tamamlandığında, commit önerisinden önce kullan.
---

# Değişikliği doğrulama

Hangi tarafa dokunulduysa o kontrolleri çalıştır; atladığın adımı kullanıcıya söyle.

## Frontend (`src/` değiştiyse)
```bash
yarn typecheck
yarn lint
yarn test
```

## Rust (`src-tauri/` değiştiyse)
```bash
cd src-tauri && cargo check
cd src-tauri && cargo clippy --all-targets -- -D warnings
cd src-tauri && cargo test
```

## Command imzası değiştiyse
Rust struct'ı ile `src/shared/types/` altındaki TS tipinin alan alan aynı olduğunu (camelCase) kontrol et.

## UI değiştiyse
`yarn tauri dev` ile uygulamayı aç (uzun sürer, arka planda çalıştır) ve değişen akışı dene. Çekirdek review döngüsünün bozulmadığını kontrol et:
1. Workspace aç → değişen dosyalar listeleniyor.
2. Bir dosyanın diff'i açılıyor, syntax highlight var.
3. Satıra yorum eklenebiliyor, dosya kapatılıp açılınca yorum yerinde.
4. Export markdown'ı doğru dosya/satır bilgisi içeriyor.

## Rapor
Neyi çalıştırdığını ve sonucunu kısaca yaz; başarısız olan varsa çıktısını göster, "geçti" deme.
