# baddy

AI agent'ların (Claude Code, Cursor vb.) yazdığı kodu **satır satır review edip feedback verebildiğin ve düzenleyebildiğin** masaüstü kod editörü. Hedef kitle: vibe coder'lar — kodu kendisi yazmayan ama agent'ın ne yaptığını anlamak, yorumlamak ve agent'a geri bildirim döndürmek isteyen kullanıcılar.

## Ürünün çekirdek döngüsü

1. Kullanıcı bir proje klasörü (workspace) açar.
2. Agent'ın yaptığı değişiklikler (git diff / değişen dosyalar) listelenir.
3. Kullanıcı diff'i okur, **satıra veya satır aralığına yorum** bırakır, gerekirse kodu elle düzenler.
4. Yorumlar agent'a geri verilebilecek formatta dışa aktarılır (markdown prompt / `.baddy/` altında JSON).

Her özellik bu döngüye hizmet etmeli. Genel amaçlı IDE özelliği (terminal, debugger, eklenti sistemi) ekleme; önce sor.

## Stack

- **Shell:** Tauri 2 (Rust, `src-tauri/`)
- **UI:** React 19 + TypeScript (strict) + Vite (`src/`)
- **Editör & syntax highlight:** CodeMirror 6 (`@codemirror/*`, diff için `@codemirror/merge`, diller için `@codemirror/lang-*`)
- **Paket yöneticisi:** `yarn` (npm/pnpm kullanma, `yarn.lock` tek kaynak)

## Komutlar

```bash
yarn tauri dev        # uygulamayı geliştirme modunda aç
yarn build            # tsc + vite build (tip kontrolü dahil)
yarn typecheck        # sadece tip kontrolü
yarn lint             # ESLint (any yasağı ve katman/import kuralları burada zorlanır)
yarn test             # Vitest
cd src-tauri && cargo clippy --all-targets -- -D warnings   # Rust lint
cd src-tauri && cargo test                                  # Rust testleri
```

Bir değişikliği "bitti" saymadan önce: TS değiştiyse `yarn typecheck && yarn lint && yarn test`, Rust değiştiyse `cargo clippy` + `cargo test`.

Notlar:
- React Compiler açık (`@rolldown/plugin-babel` + `reactCompilerPreset`). Elle `useMemo`/`useCallback` yazma.
- `eslint.config.ts` TypeScript'tir; yüklenmesi için `jiti` dev bağımlılığı gereklidir.
- `tsconfig` çok sıkı: `noUncheckedIndexedAccess` ve `exactOptionalPropertyTypes` açık. Bunları gevşetme; kodu uyarla.

## Mimari (hedef yapı)

Frontend **feature-based + Atomic Design**. Detaylar ve bağımlılık kuralları: `.claude/rules/react-frontend.md`.

```
src/
  app/                 # kabuk: providers, layout, global stiller, kısayollar
  shared/
    ui/                # atoms/ molecules/ organisms/ templates/ — domain bilmeyen ortak UI
    hooks/ lib/ types/ # ortak hook'lar, saf yardımcılar, domain tipleri
  features/
    workspace/         # klasör açma, dosya ağacı, değişen dosyalar listesi
    editor/            # CodeMirror kurulumu, extension'lar, tema, dil yükleme
    review/            # yorumlar, thread'ler, review state
    export/            # agent'a geri bildirim çıktısı
    # her feature: ui/ model/ api/ lib/ index.ts (public API)
  lib/
    tauri/             # invoke() çekirdeği ve AppError dönüşümü
src-tauri/src/
  commands/            # #[tauri::command] fonksiyonları, alana göre dosyalar (fs.rs, git.rs, review.rs)
  error.rs             # tek AppError tipi, serde ile frontend'e serialize edilir
  lib.rs               # builder, plugin ve handler kaydı
```

## Pazarlıksız kurallar

- **`any` yok.** Hiçbir biçimde (açık, örtük, `as any`, `Record<string, any>`). `unknown` + daraltma kullan.
- **Component tekrarı yok.** Yeni component yazmadan önce `src/shared/ui/` ve `src/features/*/ui/` altında ara; varsa kullan ya da variant ekleyerek genişlet.
- **Atomic Design + feature-based yapı** dışına çıkma; bağımlılık yönü `app → features → shared`.

## Araştırma ve güncellik

Bir konuda araştırma gerektiğinde (API kullanımı, kurulum, mimari kararı, hata çözümü):
- **Önce kullanılan teknolojinin resmi ve güncel dokümantasyonuna** bak: tauri.app (v2), react.dev, codemirror.net, typescriptlang.org, vite.dev, docs.rs, zustand docs. Blog yazıları, Stack Overflow ve eski sürüm dokümanları ikincil kaynak; çelişirse resmi doküman kazanır.
- Projedeki **kurulu sürümü** kontrol et (`package.json`, `Cargo.toml`) ve o sürüme ait dokümanı kullan. Tauri 1, React 18 öncesi veya CodeMirror 5 örneklerini uygulama.
- Hafızadan API yazma; emin değilsen dokümandan doğrula. Deprecated API kullanma.
- Aynı işi yapan birden fazla yöntem varsa **güncel ve önerilen** olanı seç (ör. React 19'da `ref` prop olarak, Tauri 2 capability sistemi) ve kısaca nedenini belirt.
- Yeni bir bağımlılık eklemeden önce: aktif bakımda mı, TS tipleri var mı, mevcut stack'te zaten aynı işi yapan bir şey var mı — kontrol et ve kullanıcıya söyle.

## Temel kurallar

- Dosya sistemi ve git işlemleri **Rust tarafında** yapılır; frontend sadece tipli command'leri çağırır.
- Domain tipleri (Comment, FileChange, Hunk...) iki tarafta da aynı şekle sahip olmalı; birini değiştirirsen diğerini de güncelle.
- Kullanıcının kodunu **asla** sessizce değiştirme veya kaydetme; her yazma işlemi kullanıcı aksiyonuyla olur.
- Yorumlar satır numarasına değil **anchor**'a bağlanır (bkz. `.claude/rules/review-domain.md`).

Alan bazlı detaylı kurallar `.claude/rules/` altında, tekrarlanan iş akışları `.claude/skills/` altında.
