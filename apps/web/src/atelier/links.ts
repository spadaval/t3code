import { toastManager } from "~/components/ui/toast";
import { ensureLocalApi } from "~/localApi";

export async function openUrl(href: string) {
  try {
    const url = new URL(href);
    if (!["http:", "https:"].includes(url.protocol) || url.username || url.password) {
      throw new Error("Expected an HTTP or HTTPS link without embedded credentials.");
    }
    await ensureLocalApi().shell.openExternal(url.href);
  } catch (error) {
    toastManager.add({
      type: "error",
      title: "Could not open the Atelier link",
      description: error instanceof Error ? error.message : String(error),
    });
  }
}
