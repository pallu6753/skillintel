import { useAuth } from "@/lib/auth-context";
import { Navigate } from "react-router-dom";
import { getDashboardPathForUser } from "@/lib/career-stage";

export default function Dashboard() {
  const { user, isAuthenticated } = useAuth();
  if (!isAuthenticated || !user) return <Navigate to="/login" replace />;

  return <Navigate to={getDashboardPathForUser(user)} replace />;
}
