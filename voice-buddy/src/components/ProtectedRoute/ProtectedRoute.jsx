import { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { onAuthStateChanged } from "firebase/auth";
import { auth } from "../../config/firebaseConfig";

// Renders its children only for a signed-in user.
const ProtectedRoute = ({ children }) => {
  // undefined = Firebase has not restored the session yet
  const [user, setUser] = useState(undefined);

  useEffect(() => onAuthStateChanged(auth, setUser), []);

  if (user === undefined) return null;
  return user ? children : <Navigate to="/" replace />;
};

export default ProtectedRoute;
