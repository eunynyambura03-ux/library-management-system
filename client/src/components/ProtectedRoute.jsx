import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProtectedRoute({ children }) {
  const { token } = useAuth();
  const location = useLocation();
  const storedToken = token || localStorage.getItem('token');

  if (!storedToken) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
