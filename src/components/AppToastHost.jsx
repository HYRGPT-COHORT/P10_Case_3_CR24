// Global toast host that listens for app toast events.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { getAppToastEventName } from "../Utilities/toastUtils";

const TYPE_TO_CLASS = {
  success: "text-bg-success",
  error: "text-bg-danger",
  danger: "text-bg-danger",
  warning: "text-bg-warning",
  info: "text-bg-info",
};

export default function AppToastHost() {
  const [toast, setToast] = useState(null);
  const timeoutRef = useRef(null);

  useEffect(() => {
    function onToast(event) {
      const detail = event?.detail || {};
      const message = String(detail.message || "").trim();
      if (!message) return;

      setToast({
        id: Date.now(),
        message,
        type: String(detail.type || "success").toLowerCase(),
      });
    }

    const eventName = getAppToastEventName();
    window.addEventListener(eventName, onToast);
    return () => window.removeEventListener(eventName, onToast);
  }, []);

  useEffect(() => {
    if (!toast) return;

    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    timeoutRef.current = setTimeout(() => setToast(null), 2800);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [toast]);

  const toastClass = useMemo(() => {
    if (!toast) return "text-bg-success";
    return TYPE_TO_CLASS[toast.type] || "text-bg-success";
  }, [toast]);

  if (!toast) return null;

  return (
    <div className="position-fixed top-0 end-0 p-3" style={{ zIndex: 1090 }}>
      <div className={`toast show border-0 ${toastClass}`} role="status" aria-live="polite" aria-atomic="true">
        <div className="d-flex align-items-center">
          <div className="toast-body py-2 px-3 fw-semibold">{toast.message}</div>
          <button
            type="button"
            className="btn-close btn-close-white me-2 m-auto"
            aria-label="Close"
            onClick={() => setToast(null)}
          />
        </div>
      </div>
    </div>
  );
}
