import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

export default function ProtectedRoute({ children }) {
  const { user, loading, sessionError } = useAuth();

  if (loading) {
    return <div className="page-center">Checking session...</div>;
  }

  if (sessionError) {
    return (
      <div className="page-center" role="alert">
        {sessionError}
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return children;
}
