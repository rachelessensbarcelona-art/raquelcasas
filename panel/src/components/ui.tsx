"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { X } from "lucide-react";

export function SubmitButton({
  children,
  pendingText = "Guardando…",
  className = "btn-primary",
}: {
  children: ReactNode;
  pendingText?: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className={className} disabled={pending}>
      {pending ? pendingText : children}
    </button>
  );
}

/** Diálogo modal nativo. Se cierra solo al enviar el formulario que contiene. */
export function Modal({
  trigger,
  triggerClassName = "btn-primary",
  title,
  children,
}: {
  trigger: ReactNode;
  triggerClassName?: string;
  title: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <>
      <button type="button" className={triggerClassName} onClick={() => setOpen(true)}>
        {trigger}
      </button>
      <dialog
        ref={ref}
        onClose={() => setOpen(false)}
        onSubmit={() => setTimeout(() => setOpen(false), 50)}
        className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-card bg-white p-0 shadow-xl backdrop:bg-black/30"
      >
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 className="font-bold">{title}</h2>
          <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Cerrar">
            <X className="size-4" />
          </button>
        </div>
        <div className="px-6 py-5">{open && children}</div>
      </dialog>
    </>
  );
}

/** Botón que pide confirmación antes de enviar su formulario. */
export function ConfirmButton({
  children,
  message,
  className = "btn-danger",
}: {
  children: ReactNode;
  message: string;
  className?: string;
}) {
  return (
    <button
      type="submit"
      className={className}
      onClick={(e) => {
        if (!confirm(message)) e.preventDefault();
      }}
    >
      {children}
    </button>
  );
}

/** Envía el formulario padre en cuanto cambia el select. */
export function AutoSubmitSelect(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}

export function AutoSubmitCheckbox(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input type="checkbox" {...props} onChange={(e) => e.currentTarget.form?.requestSubmit()} />;
}
