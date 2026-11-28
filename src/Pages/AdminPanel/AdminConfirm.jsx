import { useEffect, useRef, useState } from "react";

export default function AdminConfirm({ action, onClose }) {
  const dialogRef = useRef(null);
  const running = useRef(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!dialogRef.current.open) dialogRef.current.showModal();
  }, []);

  async function confirm() {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try {
      await action.run();
    } finally {
      dialogRef.current?.close();
    }
  }

  return (
    <dialog className="admin-confirm" ref={dialogRef} onClose={onClose} aria-labelledby="admin-confirm-title"
      onCancel={(event) => { if (running.current) event.preventDefault(); }}>
      <h2 id="admin-confirm-title">{action.title}</h2>
      <p>{action.detail}</p>
      <div className="admin-confirm-actions">
        <button type="button" className="btn-secondary" disabled={busy} onClick={() => dialogRef.current.close()}>Cancel</button>
        <button type="button" className="btn-danger" disabled={busy} onClick={confirm}>
          {busy ? "Working…" : action.label}
        </button>
      </div>
    </dialog>
  );
}
