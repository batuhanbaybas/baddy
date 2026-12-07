---
paths:
  - "src/features/editor/**"
  - "src/features/review/**"
---

# Editör (CodeMirror 6) kuralları

## Instance yönetimi
- `EditorView` bir kez `useEffect` içinde oluşturulur, unmount'ta `view.destroy()` edilir. Her render'da yeniden oluşturma.
- Dosya değişince view'ı yok etme; `view.setState(EditorState.create(...))` veya transaction ile içeriği değiştir.
- Değişken ayarlar (tema, dil, readOnly) `Compartment` ile yönetilir ve `reconfigure` ile değiştirilir.
- React state ↔ editör senkronizasyonu tek yönlü olsun: editör kendi dokümanının sahibi, React'a `updateListener` ile bildirir. Her tuş vuruşunda React state'e tüm dokümanı yazma.

## Extension yazma
- Her extension `src/features/editor/lib/extensions/<isim>.ts` içinde, `Extension` döndüren bir fonksiyon olarak export edilir.
- Yorum işaretleri için: `StateField` + `StateEffect` ile veri, `gutter()` ile gutter marker, `Decoration.widget({ block: true })` ile satır altı yorum kutusu.
- Satır vurgusu için `Decoration.line`; aralık vurgusu için `Decoration.mark`.
- Widget içinde React render etmek gerekiyorsa `createRoot` kullan ve `WidgetType.destroy()` içinde `root.unmount()` çağır.

## Diff görünümü
- Agent değişiklikleri için `@codemirror/merge` (`MergeView` yan yana veya `unifiedMergeView` tek panel).
- Yorumlar hem eski (`old`) hem yeni (`new`) tarafa bağlanabilir; hangi tarafta olduğunu her zaman sakla.

## Syntax highlighting
- Diller `@codemirror/lang-*` paketlerinden, dosya uzantısına göre **lazy** yüklenir (`src/features/editor/lib/languages.ts` içindeki harita).
- Desteklenmeyen uzantı → düz metin, hata değil.
- Highlight renkleri `HighlightStyle` ile tanımlanır ve light/dark temanın parçasıdır; CSS değişkenlerini kullan.

## Performans
- 10k+ satırlık dosyalar açılabilmeli. Tüm dokümanı tarayan `ViewPlugin`'lerde sadece `view.visibleRanges` üzerinde çalış.
