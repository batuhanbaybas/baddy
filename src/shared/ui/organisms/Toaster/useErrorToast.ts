import { useEffect } from "react";
import { toast } from "./toast";

/**
 * Shows `error` as a toast whenever a new one arrives (`null` clears nothing: toasts leave on their own).
 * `prefix` goes in front of the error's message. Pass the error object as it comes from a query or mutation:
 * it must keep its identity between renders, or the toast would show again on every render.
 */
export function useErrorToast(error: { message: string } | null | undefined, prefix?: string): void {
  useEffect(() => {
    if (error) toast.error(prefix === undefined ? error.message : `${prefix} ${error.message}`);
  }, [error, prefix]);
}
