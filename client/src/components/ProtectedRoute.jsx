import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children }) => {
  const { isAuthenticated, hydrated } = useAuth();

  // Do NOT redirect while the token is still being read from localStorage.
  // Show a full-screen spinner instead — it lasts at most one render cycle.
  if (!hydrated) {
    return (
      <div className="hydration-spinner">
        <span className="spinner"></span>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
