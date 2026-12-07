/** Koşullu CSS sınıf isimlerini birleştirir; falsy değerleri atlar. */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
