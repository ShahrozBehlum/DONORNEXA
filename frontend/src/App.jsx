// All page routes of the website
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import PublicLayout from "./layouts/PublicLayout";
import DonorLayout from "./layouts/DonorLayout";
import HospitalLayout from "./layouts/HospitalLayout";
import AdminLayout from "./layouts/AdminLayout";

import Home from "./pages/Home";
import About from "./pages/About";
import Contact from "./pages/Contact";
import ActiveEmergencies from "./pages/ActiveEmergencies";
import Login from "./pages/Login";
import Register from "./pages/Register";
import NotFound from "./pages/NotFound";

import DonorDashboard from "./pages/donor/DonorDashboard";
import DonorProfile from "./pages/donor/DonorProfile";
import EditDonorProfile from "./pages/donor/EditDonorProfile";
import DonorRequests from "./pages/donor/DonorRequests";
import DonationHistory from "./pages/donor/DonationHistory";
import DonorNotifications from "./pages/donor/DonorNotifications";

import HospitalDashboard from "./pages/hospital/HospitalDashboard";
import HospitalProfile from "./pages/hospital/HospitalProfile";
import CreateBloodRequest from "./pages/hospital/CreateBloodRequest";
import HospitalManageRequests from "./pages/hospital/ManageRequests";
import MatchedDonors from "./pages/hospital/MatchedDonors";
import BloodInventory from "./pages/hospital/BloodInventory";
import HospitalNotifications from "./pages/hospital/HospitalNotifications";

import AdminDashboard from "./pages/admin/AdminDashboard";
import ManageUsers from "./pages/admin/ManageUsers";
import ManageDonors from "./pages/admin/ManageDonors";
import ManageHospitals from "./pages/admin/ManageHospitals";
import AdminManageRequests from "./pages/admin/ManageRequests";
import AdminNotifications from "./pages/admin/AdminNotifications";
import ManageDonations from "./pages/admin/ManageDonations";
import ManageCities from "./pages/admin/ManageCities";
import Reports from "./pages/admin/Reports";
import AuditLogs from "./pages/admin/AuditLogs";
import ContactMessages from "./pages/admin/ContactMessages";
import AdminSettings from "./pages/admin/AdminSettings";

function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Public pages (navbar + footer) */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/emergencies" element={<ActiveEmergencies />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="*" element={<NotFound />} />
          </Route>

          {/* Donor dashboard (sidebar layout, only for donors) */}
          <Route path="/donor" element={<ProtectedRoute roles={["donor"]}><DonorLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/donor/dashboard" replace />} />
            <Route path="dashboard" element={<DonorDashboard />} />
            <Route path="profile" element={<DonorProfile />} />
            <Route path="profile/edit" element={<EditDonorProfile />} />
            <Route path="requests" element={<DonorRequests />} />
            <Route path="history" element={<DonationHistory />} />
            <Route path="notifications" element={<DonorNotifications />} />
            <Route path="*" element={<Navigate to="/donor/dashboard" replace />} />
          </Route>

          {/* Hospital dashboard (sidebar layout, only for hospitals) */}
          <Route path="/hospital" element={<ProtectedRoute roles={["hospital"]}><HospitalLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/hospital/dashboard" replace />} />
            <Route path="dashboard" element={<HospitalDashboard />} />
            <Route path="profile" element={<HospitalProfile />} />
            <Route path="requests" element={<HospitalManageRequests />} />
            <Route path="requests/new" element={<CreateBloodRequest />} />
            <Route path="requests/:id/edit" element={<CreateBloodRequest />} />
            <Route path="requests/:id/matches" element={<MatchedDonors />} />
            <Route path="inventory" element={<BloodInventory />} />
            <Route path="notifications" element={<HospitalNotifications />} />
            <Route path="*" element={<Navigate to="/hospital/dashboard" replace />} />
          </Route>

          {/* Admin dashboard (sidebar layout, only for admins) */}
          <Route path="/admin" element={<ProtectedRoute roles={["admin"]}><AdminLayout /></ProtectedRoute>}>
            <Route index element={<Navigate to="/admin/dashboard" replace />} />
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="users" element={<ManageUsers />} />
            <Route path="donors" element={<ManageDonors />} />
            <Route path="hospitals" element={<ManageHospitals />} />
            <Route path="requests" element={<AdminManageRequests />} />
            <Route path="donations" element={<ManageDonations />} />
            <Route path="cities" element={<ManageCities />} />
            <Route path="reports" element={<Reports />} />
            <Route path="audit-logs" element={<AuditLogs />} />
            <Route path="messages" element={<ContactMessages />} />
            <Route path="settings" element={<AdminSettings />} />
            <Route path="notifications" element={<AdminNotifications />} />
            <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
