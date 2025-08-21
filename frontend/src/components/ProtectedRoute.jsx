import { Navigate, Outlet } from "react-router-dom";
import { useContext } from "react";
import { AuthContext } from "../context/AuthContext"; // Adjust the path as needed

const ProtectedRoute = () => {
  const { user } = useContext(AuthContext);

  // If user is not logged in, redirect to login page
  return user ? <Outlet /> : <Navigate to="/login" replace />;
};

export default ProtectedRoute;
