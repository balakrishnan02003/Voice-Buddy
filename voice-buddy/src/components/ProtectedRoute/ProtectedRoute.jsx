import { Navigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";

// Renders its children only for a signed-in user.
const ProtectedRoute = ({ children }) => {
  const { user } = useAuth();

  if (user === undefined) return null;
  return user ? children : <Navigate to="/" replace />;
};

export default ProtectedRoute;
