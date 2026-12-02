// Reports with simple charts made from plain HTML and CSS (no chart library).
// The numbers come from MongoDB aggregation in the backend.
import { useEffect, useState } from "react";
import { Download } from "lucide-react";
import api, { getErrorMessage } from "../../services/api";
import Alert from "../../components/Alert";
import Loader from "../../components/Loader";
import StatusBadge from "../../components/StatusBadge";

// "2026-11-09" -> "9 Nov"
function formatWeek(weekStart) {
  const date = new Date(weekStart + "T00:00:00Z");
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
}

// Biggest number in a list (used to scale the bars). At least 1, so we never divide by 0.
function findMax(numbers) {
  let max = 1;
  numbers.forEach(function (number) {
    if (number > max) max = number;
  });
  return max;
}

function Reports() {
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [exporting, setExporting] = useState(false);

  useEffect(function () {
    async function loadReport() {
      try {
        const response = await api.get("/admin/reports");
        setReport(response.data);
      } catch (err) {
        setError(getErrorMessage(err));
      }
      setLoading(false);
    }
    loadReport();
  }, []);

  // Downloads the CSV file. The route needs the login token, so a normal link cannot be used.
  async function handleExport() {
    setExporting(true);
    setError("");
    try {
      const response = await api.get("/admin/reports/export", { responseType: "blob" });
      const csvFile = new Blob([response.data], { type: "text/csv" });
      const fileUrl = URL.createObjectURL(csvFile);

      // Create a hidden link, click it, then remove it
      const link = document.createElement("a");
      link.href = fileUrl;
      link.download = "donornexa-report.csv";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(fileUrl);
    } catch (err) {
      setError("Could not export the report");
    }
    setExporting(false);
  }

  if (loading) return <Loader text="Loading reports..." />;
  if (!report) return <Alert type="error" message={error || "Could not load reports"} />;

  const maxWeek = findMax(
    report.requestsPerWeek.map(function (week) {
      return week.requests;
    })
  );
  const maxUnits = findMax(
    report.bloodGroupData.flatMap(function (row) {
      return [row.demand, row.supply];
    })
  );
  const fulfilment = report.fulfilment;
  const statusNames = Object.keys(report.requestsByStatus);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold">Reports</h1>
          <p className="mt-1 text-muted">Requests, blood group demand and supply, and fulfilment rate.</p>
        </div>
        <button className="btn-gold" onClick={handleExport} disabled={exporting}>
          <Download size={18} /> {exporting ? "Preparing..." : "Export CSV"}
        </button>
      </div>

      <Alert type="error" message={error} />

      {/* 1. Requests per week */}
      <div className="card">
        <h2 className="text-xl font-bold">Requests Per Week</h2>
        <p className="mb-4 text-sm text-muted">Blood requests created in the last 8 weeks (week starting Monday).</p>

        <div className="flex h-52 items-end gap-2 sm:gap-4">
          {report.requestsPerWeek.map(function (week) {
            const height = Math.round((week.requests / maxWeek) * 100);
            return (
              <div key={week.weekStart} className="flex h-full flex-1 flex-col justify-end text-center">
                <span className="mb-1 text-sm font-semibold">{week.requests}</span>
                <div className="w-full rounded-t-md bg-gold" style={{ height: height + "%", minHeight: week.requests > 0 ? "4px" : "0" }} />
              </div>
            );
          })}
        </div>
        <div className="mt-2 flex gap-2 sm:gap-4">
          {report.requestsPerWeek.map(function (week) {
            return (
              <span key={week.weekStart} className="flex-1 text-center text-xs text-muted">
                {formatWeek(week.weekStart)}
              </span>
            );
          })}
        </div>
      </div>

      {/* 2. Blood group demand and supply */}
      <div className="card">
        <h2 className="text-xl font-bold">Blood Group Demand and Supply</h2>
        <p className="mb-4 text-sm text-muted">Demand = units requested by hospitals. Supply = units donated. Stock = units in hospital inventories.</p>

        <div className="mb-4 flex flex-wrap gap-4 text-sm">
          <span className="flex items-center gap-2">
            <span className="h-3 w-6 rounded bg-ink" /> Demand
          </span>
          <span className="flex items-center gap-2">
            <span className="h-3 w-6 rounded bg-gold" /> Supply
          </span>
        </div>

        <div className="space-y-4">
          {report.bloodGroupData.map(function (row) {
            return (
              <div key={row.bloodGroup} className="grid grid-cols-[3rem_1fr] items-center gap-3">
                <span className="text-lg font-bold">{row.bloodGroup}</span>
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <div className="h-4 rounded bg-ink" style={{ width: (row.demand / maxUnits) * 100 + "%", minWidth: row.demand > 0 ? "4px" : "0" }} />
                    <span className="text-xs">{row.demand}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="h-4 rounded bg-gold" style={{ width: (row.supply / maxUnits) * 100 + "%", minWidth: row.supply > 0 ? "4px" : "0" }} />
                    <span className="text-xs">{row.supply}</span>
                  </div>
                  <p className="text-xs text-muted">In stock: {row.inStock} units</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* 3. Fulfilment rate */}
        <div className="card">
          <h2 className="mb-4 text-xl font-bold">Fulfilment Rate</h2>

          <p className="flex justify-between text-sm font-medium">
            <span>Requests fulfilled</span>
            <span>
              {fulfilment.fulfilledRequests} of {fulfilment.requests} ({fulfilment.requestFulfilmentRate}%)
            </span>
          </p>
          <div className="mb-5 mt-1 h-4 overflow-hidden rounded-full bg-gray-200" role="progressbar" aria-valuenow={fulfilment.requestFulfilmentRate} aria-valuemin="0" aria-valuemax="100" aria-label="Request fulfilment rate">
            <div className="h-full bg-gold" style={{ width: fulfilment.requestFulfilmentRate + "%" }} />
          </div>

          <p className="flex justify-between text-sm font-medium">
            <span>Units donated</span>
            <span>
              {fulfilment.unitsFulfilled} of {fulfilment.unitsNeeded} ({fulfilment.unitsFulfilmentRate}%)
            </span>
          </p>
          <div className="mt-1 h-4 overflow-hidden rounded-full bg-gray-200" role="progressbar" aria-valuenow={fulfilment.unitsFulfilmentRate} aria-valuemin="0" aria-valuemax="100" aria-label="Units fulfilment rate">
            <div className="h-full bg-ink" style={{ width: fulfilment.unitsFulfilmentRate + "%" }} />
          </div>
          <p className="mt-3 text-xs text-muted">Cancelled requests are not counted.</p>
        </div>

        {/* 4. Requests by status */}
        <div className="card">
          <h2 className="mb-4 text-xl font-bold">Requests By Status</h2>
          {statusNames.length === 0 ? (
            <p className="text-muted">No requests yet.</p>
          ) : (
            <ul className="divide-y divide-gray-200">
              {statusNames.map(function (status) {
                return (
                  <li key={status} className="flex items-center justify-between py-2">
                    <StatusBadge status={status} />
                    <span className="font-bold">{report.requestsByStatus[status]}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

export default Reports;
