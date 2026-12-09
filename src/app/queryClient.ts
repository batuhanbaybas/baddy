import { createQueryClient } from "@/lib/tauri";

/** Shared by the provider in `main.tsx` and the router (loaders prefetch through its context). */
export const queryClient = createQueryClient();
