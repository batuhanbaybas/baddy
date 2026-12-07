---
name: add-editor-extension
description: CodeMirror 6 editörüne yeni bir extension ekler — gutter işareti, satır vurgusu, satır altı widget (yorum kutusu gibi), klavye kısayolu veya state alanı. Editörün görünümünü veya davranışını değiştiren her iş için kullan.
---

# CodeMirror extension ekleme

## 1. Hangi yapı taşı?
| İhtiyaç | Kullan |
|---|---|
| Extension'a ait veri (örn. yorum listesi) | `StateField` + `StateEffect` |
| Satır numarası yanında işaret | `gutter({ markers })` + `GutterMarker` |
| Tüm satırı renklendirme | `Decoration.line({ class })` |
| Metin aralığını vurgulama | `Decoration.mark({ class })` |
| Satırın altına blok (yorum kutusu) | `Decoration.widget({ block: true, side: 1, widget })` |
| Viewport'a bağlı hesaplama | `ViewPlugin` (sadece `view.visibleRanges`) |
| Kısayol | `keymap.of([...])` — tuşu ayrıca `src/app/shortcuts.ts`'e kaydet |

Blok decoration'lar `ViewPlugin`'den verilemez; `StateField` içinden `EditorView.decorations.from(field)` ile verilmeli.

## 2. Dosya iskeleti
`src/features/editor/lib/extensions/<isim>.ts`:

```ts
import { StateField, StateEffect, type Extension } from "@codemirror/state";
import { EditorView, Decoration, type DecorationSet } from "@codemirror/view";

export const setItems = StateEffect.define<Item[]>();

const itemsField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(deco, tr) {
    deco = deco.map(tr.changes);           // düzenlemelerde konumları kaydır
    for (const e of tr.effects) if (e.is(setItems)) deco = build(tr.state, e.value);
    return deco;
  },
  provide: (f) => EditorView.decorations.from(f),
});

export function itemsExtension(): Extension {
  return [itemsField, baseTheme];
}
```

## 3. React'tan veri gönderme
Extension verisini React'tan `view.dispatch({ effects: setItems.of(items) })` ile gönder; extension'ı yeniden oluşturma.

## 4. Widget içinde React
`WidgetType` alt sınıfında `toDOM()` içinde `createRoot(el).render(...)`, `destroy()` içinde `root.unmount()`. Widget'ın `eq()` metodunu yaz ki gereksiz yere yeniden çizilmesin.

## 5. Stil
`EditorView.baseTheme({ ".cm-baddy-comment": { ... } })` ve renkler için CSS değişkenleri. Sınıf adlarına `cm-baddy-` öneki ver.

## 6. Doğrula
`yarn typecheck` ve `yarn lint`, ardından `yarn tauri dev` ile büyük bir dosyada (5k+ satır) kaydırma ve düzenlemenin akıcı olduğunu kontrol et.
