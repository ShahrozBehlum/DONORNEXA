// Protects pages. Usage:
//   <ProtectedRoute roles={["donor"]}> <DonorPage /> </ProtectedRoute>
// - not logged in           -> goes to /login
// - logged in, wrong role   -> goes to the user's own dashboard
import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { dashboardPaths } from "../services/constants";
import Loader from "./Loader";

function ProtectedRoute({ roles, children }) {
  const { user, loading } = useAuth();

  // Still checking the saved token
  if (loading) {
    return <Loader text="Checking your login..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (roles && !roles.includes(user.role)) {
    return <Navigate to={dashboardPaths[user.role]} replace />;
  }

  return children;
}

export default ProtectedRoute;
