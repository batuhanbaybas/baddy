/** Use instead of non-null assertions (`!`): throws a descriptive error when the condition fails and narrows the type. */
export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(`Assertion failed: ${message}`);
}

/** Guarantees at compile time that every case of a discriminated union is handled. */
export function assertNever(value: never): never {
  throw new Error(`Unexpected value: ${JSON.stringify(value)}`);
}
