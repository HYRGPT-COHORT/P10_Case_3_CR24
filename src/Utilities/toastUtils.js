// Lightweight app-wide toast dispatcher.
const APP_TOAST_EVENT = "its:toast";

export function showAppToast(message, type = "success") {
  const text = String(message || "").trim();
  if (!text || typeof window === "undefined") return;

  window.dispatchEvent(
    new CustomEvent(APP_TOAST_EVENT, {
      detail: {
        message: text,
        type,
      },
    })
  );
}

export function getAppToastEventName() {
  return APP_TOAST_EVENT;
}
