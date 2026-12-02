// Warning box for hospitals that are not verified yet (shows nothing when verified)
import { Clock, XCircle } from "lucide-react";

function VerificationNotice({ status }) {
  if (status === "verified") return null;

  if (status === "rejected") {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-red-300 bg-red-50 p-4 text-red-800">
        <XCircle size={22} className="mt-0.5 shrink-0" />
        <p>Your hospital registration was rejected by the admin. You cannot create blood requests. Please contact the DonorNexa admin.</p>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-yellow-300 bg-yellow-50 p-4 text-yellow-900">
      <Clock size={22} className="mt-0.5 shrink-0" />
      <p>Your hospital is waiting for admin verification. You can create blood requests after it is verified.</p>
    </div>
  );
}

export default VerificationNotice;
