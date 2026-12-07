/** Non-null assertion (`!`) yerine kullan: değer yoksa açıklayıcı hata fırlatır ve tipi daraltır. */
export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`Assertion failed: ${message}`);
}

/** Discriminated union'larda tüm durumların ele alındığını derleme zamanında garanti eder. */
export function assertNever(value: never): never {
  throw new Error(`Beklenmeyen değer: ${JSON.stringify(value)}`);
}
