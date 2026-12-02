// Spinner shown while data is loading
import { Loader2 } from "lucide-react";

function Loader({ text }) {
  return (
    <div className="flex items-center justify-center gap-2 py-12 text-muted" role="status">
      <Loader2 className="animate-spin text-gold" size={24} />
      <span>{text || "Loading..."}</span>
    </div>
  );
}

export default Loader;
