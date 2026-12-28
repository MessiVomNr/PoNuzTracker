import React, { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import "./GenlockeConfirm.css";

function GenlockeConfirmDialog({ request, onAnswer }) {
  const ref = useRef(null);
  const cancelRef = useRef(null);
  const titleId = useId();
  const descriptionId = useId();

  useEffect(() => {
    const dialog = ref.current;
    const previousFocus = document.activeElement;
    dialog.showModal();
    cancelRef.current?.focus();
    return () => {
      if (dialog.open) dialog.close();
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, []);

  return createPortal(
    <dialog ref={ref} className="genlocke-confirm"
      aria-labelledby={titleId} aria-describedby={descriptionId}
      onCancel={event => { event.preventDefault(); onAnswer(false); }}
      onClick={event => { if (event.target === event.currentTarget) onAnswer(false); }}>
      <div className="genlocke-confirm-body">
        <div className="genlocke-confirm-heading">
          <span className={"genlocke-confirm-icon" + (request.danger ? " danger" : "")} aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3 2 20h20L12 3Z" /><path d="M12 9v4m0 3h.01" />
            </svg>
          </span>
          <h2 id={titleId}>{request.title}</h2>
        </div>
        <p id={descriptionId}>{request.message}</p>
        <div className="genlocke-confirm-actions">
          <button ref={cancelRef} type="button" className="genlocke-confirm-cancel"
            onClick={() => onAnswer(false)}>Abbrechen</button>
          <button type="button" className={"genlocke-confirm-accept" + (request.danger ? " danger" : "")}
            onClick={() => onAnswer(true)}>{request.confirmLabel}</button>
        </div>
      </div>
    </dialog>,
    document.body
  );
}

// Asynchronous confirmation with at most one pending request per owner.
export default function useGenlockeConfirm() {
  const [request, setRequest] = useState(null);
  const pending = useRef(null);

  useEffect(() => () => {
    if (pending.current) {
      pending.current(false);
      pending.current = null;
    }
  }, []);

  function askConfirm(message, { title = "Bestätigung", confirmLabel = "Bestätigen", danger = false } = {}) {
    if (pending.current) return Promise.resolve(false);
    return new Promise(resolve => {
      pending.current = resolve;
      setRequest({ message, title, confirmLabel, danger });
    });
  }

  function answer(accepted) {
    const resolve = pending.current;
    pending.current = null;
    setRequest(null);
    resolve?.(accepted);
  }

  return {
    askConfirm,
    confirmDialog: request ? <GenlockeConfirmDialog request={request} onAnswer={answer} /> : null,
  };
}
