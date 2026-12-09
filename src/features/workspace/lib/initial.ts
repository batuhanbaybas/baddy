/** The first letter of a name, upper case, for a small badge ("?" when the name has no letters or digits). */
export function initialOf(name: string): string {
  const letter = /[\p{L}\p{N}]/u.exec(name)?.[0];
  return letter ? letter.toLocaleUpperCase() : "?";
}
