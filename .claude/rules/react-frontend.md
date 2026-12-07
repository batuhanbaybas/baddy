---
paths:
  - "src/**/*.{ts,tsx,css}"
---

# React / TypeScript kuralları

Bu kurallar **pazarlıksızdır**. Uyulamayan bir durum çıkarsa kuralı esnetme, kullanıcıya sor.

## 1. Mimari: Feature-based + Atomic Design

```
src/
  app/                      # uygulama kabuğu: providers, layout, routing, global stiller, shortcuts
  shared/                   # feature'dan BAĞIMSIZ, her yerde kullanılabilen kod
    ui/
      atoms/                # Button, IconButton, Icon, Input, Badge, Kbd, Spinner, Tooltip...
      molecules/            # SearchField, LabeledInput, MenuItem, Tabs, EmptyState...
      organisms/            # Panel, SplitPane, Toolbar, Dialog, ContextMenu...
      templates/            # sayfa iskeletleri: ReviewLayout (slot'lu, veri bilmez)
    hooks/                  # useHotkey, useDisclosure, useResizeObserver...
    lib/                    # saf yardımcılar (cn, format, assert)
    types/                  # paylaşılan domain tipleri (Rust tipleriyle eşleşir)
  features/
    <feature>/              # workspace, editor, review, export...
      ui/                   # feature'a özgü component'ler (shared/ui'yi BİRLEŞTİRİR)
      model/                # store (Zustand), selector'lar, saf domain mantığı
      api/                  # bu feature'ın Tauri command wrapper'ları
      lib/                  # feature içi yardımcılar
      index.ts              # PUBLIC API — dışarıya sadece buradan export
  lib/
    tauri/                  # invoke() çekirdeği, AppError dönüşümü
```

### Bağımlılık yönü (tek yönlü, asla ters değil)
`app → features → shared`
- `shared/` hiçbir `features/` veya `app/` dosyasını import etmez.
- Bir feature başka bir feature'ın **iç** dosyasını import etmez; sadece `features/<x>/index.ts` üzerinden.
- Atomic katmanlar sadece **aşağı** import eder: organism → molecule → atom. Atom başka atom dışında hiçbir şey import etmez (Icon gibi istisnalar hariç).

### Atomic katman tanımları
- **Atom:** tek sorumluluklu, durum tutmayan (gerekirse sadece kontrollü prop), domain bilmeyen öğe.
- **Molecule:** birkaç atomun tek bir amaç için birleşimi.
- **Organism:** bağımsız bir arayüz bölümü; molecule/atom birleşimi, kendi iç UI state'i olabilir ama **domain verisi bilmez**.
- **Template:** sadece yerleşim; içeriği `children`/slot prop'larıyla alır.
- **Domain bilen her component** (`Comment`, `FileChange` gibi tipleri alan) `features/<x>/ui/` altına gider, shared'e değil.

## 2. Component tekrarı YASAK
- Yeni bir component yazmadan önce `src/shared/ui/` ve ilgili `features/*/ui/` altında **ara** (Glob/Grep). Benzeri varsa onu kullan veya prop/variant ekleyerek genişlet.
- İki yerde aynı JSX yapısı (2+ kez tekrarlanan buton stili, liste satırı, başlık+aksiyon yapısı) görürsen hemen ortak component'e çıkar.
- Görsel farklılıklar `variant` / `size` prop'larıyla çözülür (union tipler: `variant: "primary" | "ghost" | "danger"`), kopyalanmış component ile değil.
- Bir feature'a özgü component ikinci bir feature'da da lazım olursa: domain bilmiyorsa `shared/ui`'ye taşı; biliyorsa sahibi olan feature'ın `index.ts`'inden export et.
- Ham HTML öğesi (`<button>`, `<input>`) feature kodunda kullanılmaz; her zaman shared atom'u kullan.

## 3. TypeScript
- **`any` kesinlikle yasak** — açık (`: any`), örtük (implicit any), `as any`, `any[]`, `Record<string, any>`, `Function` tipi dahil. Eslint'te `@typescript-eslint/no-explicit-any: error` ve `no-unsafe-*` kuralları açık olmalı.
- Bilinmeyen veri → `unknown` + type guard / şema doğrulama (dış kaynaktan gelen JSON, `.baddy/` dosyaları, Tauri yanıtları).
- `as` ile tip zorlama sadece kaçınılmazsa ve yanında neden yazılıyorsa; `as unknown as T` yasak.
- `// @ts-ignore` yasak; `// @ts-expect-error` sadece açıklamalı ve geçici.
- Non-null assertion (`!`) yerine daralt veya `assert` helper'ı kullan.
- Props tipleri `type XProps = {...}` olarak component'in yanında; HTML öğesini saran atom'lar `ComponentPropsWithoutRef<"button">` gibi native prop'ları genişletir.
- Durum modelleri için discriminated union (`{ status: "loading" } | { status: "ready"; data: T } | { status: "error"; error: AppError }`), boolean bayrak yığını değil.
- `enum` yerine `as const` nesne + union tip.

## 4. React
- Sadece function component + hooks. React 19 özelliklerini kullan: `ref` prop olarak (forwardRef gereksiz), `use`, `useActionState`, `useOptimistic` uygun yerlerde.
- React Compiler varsayımıyla yaz: gereksiz `useMemo`/`useCallback` ekleme; React kurallarına (hooks kuralları, render'da yan etki yok, props/state mutasyonu yok) tam uy.
- Named export. `default export` yok (lazy-load gereken yerler hariç).
- Dosya adları: component `PascalCase.tsx`, hook `useX.ts`, diğerleri `camelCase.ts`. Her component kendi klasöründe: `Button/Button.tsx`, `Button/Button.module.css`, `Button/index.ts`.
- Bir component ~150 satırı geçerse parçala.
- Import'lar `@/` alias'ı ile (`@/shared/ui`, `@/features/review`); `../../..` gibi derin relatif import yok. Alias `tsconfig.json` (`paths`) ve `vite.config.ts` (`resolve.alias`) içinde tanımlı olmalı. Aynı klasör içi relatif import serbest.
- Her atomic katman ve feature bir `index.ts` barrel'ı ile dışa açılır; dışarıdan iç dosya yoluna import yok.

## 5. Tauri çağrıları
- `invoke()` sadece `src/lib/tauri/` ve `features/*/api/` içinde. UI component'inde doğrudan `invoke` yok.
- Rust hataları `AppError` (`{ kind: string; message: string }`) olarak normalize edilir.

## 6. State
- Lokal UI state → `useState` / `useReducer`.
- Feature'lar arası paylaşılan state → feature başına Zustand store (`features/<x>/model/store.ts`), selector ile okunur (tüm store'a abone olma).
- Disk/Rust tek doğruluk kaynağıdır; store bir önbellektir.

## 7. Stil
- CSS Modules + `src/app/styles/tokens.css` içindeki design token'ları (renk, boşluk, radius, font). Sabit renk/piksel değeri yazma, token kullan.
- Light/dark tema token'lar üzerinden.
