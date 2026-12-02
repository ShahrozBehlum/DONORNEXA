// A simple popup window. Click the dark area, press Escape or click X to close it.
import { useEffect } from "react";
import { X } from "lucide-react";

function Modal({ title, onClose, children }) {
  // Close when the Escape key is pressed
  useEffect(
    function () {
      function handleKey(event) {
        if (event.key === "Escape") onClose();
      }
      document.addEventListener("keydown", handleKey);
      return function () {
        document.removeEventListener("keydown", handleKey);
      };
    },
    [onClose]
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      {/* stopPropagation: a click inside the box must not close the popup */}
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
        onClick={function (event) {
          event.stopPropagation();
        }}
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <h2 className="text-2xl font-bold">{title}</h2>
          <button onClick={onClose} className="rounded-lg p-1 text-muted hover:bg-mist hover:text-ink" aria-label="Close">
            <X size={22} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export default Modal;
