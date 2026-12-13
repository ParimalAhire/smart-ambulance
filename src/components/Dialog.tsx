import { useEffect, useId, useRef, type ReactNode } from 'react';

type Props = { title: string; body: string; onDismiss: () => void; children: ReactNode };

export function Dialog({ title, body, onDismiss, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = ref.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onDismiss();
      }}
      className="m-auto w-[min(24rem,calc(100vw-2rem))] rounded-[16px] border border-line bg-white p-5 text-ink shadow-card sm:p-6"
    >
      <h2 id={titleId} className="text-xl font-bold text-ink">
        {title}
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-muted sm:text-base">{body}</p>
      <div className="mt-5 flex flex-col gap-2.5">{children}</div>
    </dialog>
  );
}
