---
name: add-ui-component
description: Yeni bir React UI component'i ekler veya mevcut birini genişletir — önce tekrar kontrolü yapar, Atomic Design katmanını (atom/molecule/organism/template) veya feature'a ait olup olmadığını belirler, any'siz tipli prop'larla yazar. Arayüze buton, liste, panel, form öğesi vb. eklenecek her işte kullan.
---

# UI component ekleme

## 1. Önce ara — tekrar yasak
Yazmadan önce mevcut component'leri tara:

```bash
ls src/shared/ui/atoms src/shared/ui/molecules src/shared/ui/organisms src/shared/ui/templates
```
Ardından Grep ile benzer isim/rol ara (`Button`, `List`, `Row`, `Panel`, `Badge`...) hem `src/shared/ui` hem `src/features/*/ui` altında.

- **Aynısı var** → kullan.
- **Benzeri var, küçük fark** → yeni `variant`/`size`/slot prop'u ekleyerek genişlet; mevcut kullanımları bozma.
- **Yok** → devam et.

## 2. Nereye ait?
```
Domain tipi (Comment, FileChange, ReviewSession...) alıyor mu?
├─ Evet → src/features/<feature>/ui/<Name>/
└─ Hayır → src/shared/ui/<katman>/<Name>/
    ├─ Tek öğe, tek sorumluluk, başka atom'a ihtiyaç yok (Icon hariç) → atoms
    ├─ Birkaç atomun tek amaçlı birleşimi                               → molecules
    ├─ Bağımsız arayüz bölümü, iç UI state'i olabilir                    → organisms
    └─ Sadece yerleşim, içerik slot/children ile gelir                   → templates
```
Emin değilsen daha alt katmanı seç ve kullanıcıya belirt.

## 3. Dosya yapısı
```
<Name>/
  <Name>.tsx
  <Name>.module.css
  index.ts            # export { Name } from "./Name"; export type { NameProps } from "./Name";
```
Ardından katmanın `index.ts` barrel'ına ekle.

## 4. Referans örnekler
Kalıbı kopyalamak yerine bu mevcut dosyalara bak:
- Atom: `src/shared/ui/atoms/Button/Button.tsx` — native prop'ları `ComponentPropsWithRef<"button">` ile genişletir, `variant`/`size` union'ları, sınıflar `cn()` ile.
- Molecule: `src/shared/ui/molecules/EmptyState/EmptyState.tsx` — içerik ve aksiyon `ReactNode` slot'ları ile.

Kontrol listesi:
- `any` yok; event/handler tipleri React'ın tiplerinden (`MouseEvent<HTMLButtonElement>` vb.).
- React 19: `ref` normal prop olarak gelir, `forwardRef` kullanma.
- Gereksiz `useMemo`/`useCallback` yok.
- Renk, boşluk, radius → `tokens.css` değişkenleri.
- Erişilebilirlik: ikon-only butonlarda `aria-label` zorunlu (tipte zorunlu yap), klavyeyle odaklanabilir.
- Shared component'te feature import'u veya domain tipi yok.

## 5. Tekrarı temizle
Yeni component, kodda zaten elle yazılmış benzer JSX'in yerine geçebiliyorsa o yerleri de yeni component'e geçir.

## 6. Doğrula
`yarn typecheck` ve `yarn lint`, sonra `verify-change` skill'i.
