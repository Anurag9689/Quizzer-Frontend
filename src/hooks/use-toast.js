import { toast as sonnerToast } from "sonner";

export function toast({ title, description, variant } = {}) {
  const message = title || description || "";
  const opts = title && description ? { description } : undefined;
  if (variant === "destructive") {
    return sonnerToast.error(message, opts);
  }
  return sonnerToast(message, opts);
}

export function useToast() {
  return {
    toast,
    dismiss: (id) => sonnerToast.dismiss(id),
  };
}
