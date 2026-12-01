import { useEffect, useId } from "react";
import { X } from "lucide-react";

interface ModalProps {
  onClose: () => void;
  isClosing: boolean;
  title: string;
  icon?: React.ReactNode; // shown before the title
  className?: string;
  children: React.ReactNode;
}

// A sheet from the bottom on phones, a centred card from md up. Escape, the close button
// and a click outside all close it.
export default function Modal({ onClose, isClosing, title, icon, className = "", children }: ModalProps) {
  const titleId = useId();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className={`flex fixed inset-0 items-end md:items-center justify-center md:p-3 bg-ink/60 z-50 ${isClosing ? "animate-fadeOut" : "animate-fadeIn"}`}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className={`w-full bg-surface/95 md:bg-surface/85 backdrop-blur-md border border-b-0 md:border-b border-fg/8 shadow-2xl shadow-ink/50 rounded-t-2xl md:rounded-2xl max-h-[90dvh] md:max-h-full overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)] md:pb-0 ${isClosing ? "animate-modalOut" : "animate-modalIn"} ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-5 md:px-6 pt-5 pb-4">
          <h2 id={titleId} className="flex items-center gap-2.5 text-base font-semibold text-fg">
            {icon}
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="-m-2 p-2 rounded-lg text-fg-4 hover:text-fg hover:bg-fg/5 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
