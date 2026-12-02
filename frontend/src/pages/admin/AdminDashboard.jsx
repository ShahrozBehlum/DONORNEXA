// Admin dashboard: system numbers (loaded with MongoDB aggregation in the backend)
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users, Heart, Building2, ShieldCheck, Clock, ClipboardList, Activity, CheckCircle2 } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import StatCard from "../../components/StatCard";

function AdminDashboard() {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(function () {
    async function loadStats() {
      try {
        const response = await api.get("/admin/dashboard");
        setStats(response.data);
      } catch (err) {
        setError(getErrorMessage(err));
      }
      setLoading(false);
    }
    loadStats();
  }, []);

  if (loading) return <Loader text="Loading dashboard..." />;
  if (!stats) return <Alert type="error" message={error || "Could not load the dashboard"} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        <p className="mt-1 text-muted">A quick look at everything happening in DonorNexa.</p>
      </div>

      {/* Hospitals waiting for the admin */}
      {stats.pendingHospitals > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-ink p-5 text-white">
          <p>
            <span className="font-bold text-gold">{stats.pendingHospitals}</span> hospital(s) are waiting for verification.
          </p>
          <Link to="/admin/hospitals?status=pending" className="btn-gold !py-2">
            Review Hospitals
          </Link>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={Users} label="Total Users" value={stats.totalUsers} />
        <StatCard icon={Heart} label="Total Donors" value={stats.totalDonors} />
        <StatCard icon={Building2} label="Total Hospitals" value={stats.totalHospitals} />
        <StatCard icon={ShieldCheck} label="Verified Hospitals" value={stats.verifiedHospitals} />
        <StatCard icon={Clock} label="Pending Hospitals" value={stats.pendingHospitals} />
        <StatCard icon={ClipboardList} label="Total Blood Requests" value={stats.totalRequests} />
        <StatCard icon={Activity} label="Active Requests" value={stats.activeRequests} />
        <StatCard icon={CheckCircle2} label="Completed Donations" value={stats.completedDonations} />
      </div>

      <div className="card">
        <h2 className="mb-3 text-xl font-bold">Quick Links</h2>
        <div className="flex flex-wrap gap-3">
          <Link to="/admin/hospitals" className="btn-outline">Hospitals</Link>
          <Link to="/admin/donors" className="btn-outline">Donors</Link>
          <Link to="/admin/users" className="btn-outline">Users</Link>
          <Link to="/admin/requests" className="btn-outline">Blood Requests</Link>
          <Link to="/admin/reports" className="btn-outline">Reports</Link>
          <Link to="/admin/cities" className="btn-outline">Cities</Link>
          <Link to="/admin/audit-logs" className="btn-outline">Audit Logs</Link>
        </div>
      </div>
    </div>
  );
}

export default AdminDashboard;
