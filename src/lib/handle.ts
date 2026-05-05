import { toast } from "@/hooks/use-toast";

/**
 * Standard supabase error toast + optional success toast/callback.
 * Returns true on success, false on error.
 */
export const handle = async (
  promise: PromiseLike<{ error: { message: string } | null }>,
  opts: { success?: string; onSuccess?: () => void | Promise<void> } = {},
) => {
  const { error } = await promise;
  if (error) {
    toast({ title: "Error", description: error.message, variant: "destructive" });
    return false;
  }
  if (opts.success) toast({ title: opts.success });
  if (opts.onSuccess) await opts.onSuccess();
  return true;
};
