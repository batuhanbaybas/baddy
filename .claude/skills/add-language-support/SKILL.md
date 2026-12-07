---
name: add-language-support
description: Editöre yeni bir programlama dili için syntax highlighting desteği ekler (CodeMirror lang paketi veya legacy mode). Bir dosya türü düz metin olarak görünüyorsa veya kullanıcı yeni bir dil istediğinde kullan.
---

# Dil desteği ekleme

## 1. Paketi bul
Öncelik sırası:
1. Resmi paket: `@codemirror/lang-<dil>` (javascript, python, rust, html, css, json, markdown, sql, java, cpp, php, go, xml, yaml...).
2. Yoksa `@codemirror/legacy-modes` içindeki StreamLanguage modu (örn. shell, toml, ruby, swift).
3. İkisi de yoksa kullanıcıya sor; kendi Lezer grammar'ını yazma.

```bash
yarn add @codemirror/lang-<dil>
```

## 2. Haritaya ekle
`src/features/editor/lib/languages.ts` içindeki haritaya **lazy** loader olarak ekle:

```ts
const loaders: Record<string, () => Promise<LanguageSupport | StreamLanguage<unknown>>> = {
  py: () => import("@codemirror/lang-python").then((m) => m.python()),
  sh: () =>
    import("@codemirror/legacy-modes/mode/shell").then((m) => StreamLanguage.define(m.shell)),
  // ...
};
```

- Bir dilin tüm uzantılarını ekle (örn. `ts`, `tsx`, `mts`, `cts`).
- Uzantısız özel dosyaları (`Dockerfile`, `Makefile`) dosya adına göre eşle.
- Static import yapma; bundle büyür.

## 3. Highlight stilini kontrol et
Yeni dilin token'ları (`tags.*`) mevcut `HighlightStyle`'da renkleniyor mu bak; light ve dark temada eksik renk varsa ekle.

## 4. Doğrula
- `yarn typecheck` ve `yarn lint`
- `yarn tauri dev` ile o dilde bir örnek dosya aç; diff görünümünde de highlight'ın çalıştığını kontrol et.
