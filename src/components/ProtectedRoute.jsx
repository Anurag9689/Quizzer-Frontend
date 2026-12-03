import { Navigate, useLocation } from "react-router-dom";
import { getDashboardPath, useAuth } from "@/contexts/AuthContext";
import { Spinner } from "@/components/ui/Spinner";

export default function ProtectedRoute({ allowedRoles, children }) {
  const { currentUser, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Spinner label="Checking session..." />
      </div>
    );
  }

  if (!currentUser) {
    const redirect = encodeURIComponent(location.pathname + location.search);
    return <Navigate to={`/login?redirect=${redirect}`} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(currentUser.user_type)) {
    return <Navigate to={getDashboardPath(currentUser.user_type)} replace />;
  }

  return children;
}
