// Shows a success or error message
import { CheckCircle2, AlertCircle } from "lucide-react";

function Alert({ type, message }) {
  if (!message) return null;

  const isSuccess = type === "success";
  const colors = isSuccess
    ? "border-green-300 bg-green-50 text-green-800"
    : "border-red-300 bg-red-50 text-red-800";

  return (
    <div role="alert" className={"flex items-start gap-2 rounded-lg border px-4 py-3 text-sm " + colors}>
      {isSuccess ? <CheckCircle2 size={18} className="mt-0.5 shrink-0" /> : <AlertCircle size={18} className="mt-0.5 shrink-0" />}
      <span>{message}</span>
    </div>
  );
}

export default Alert;
