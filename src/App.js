import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { initSocket, disconnectSocket } from './utils/socket';

// Pages
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import DriverDashboard from './pages/DriverDashboard';
import CustomerDashboard from './pages/CustomerDashboard';
import TrackingPage from './pages/TrackingPage';

function App() {
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    if (user && user.token) {
      initSocket(user.token);
    }

    return () => {
      disconnectSocket();
    };
  }, [user]);

  const PrivateRoute = ({ children, allowedRoles }) => {
    if (!user) {
      return <Navigate to="/login" />;
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
      return <Navigate to="/" />;
    }

    return children;
  };

  const getDashboard = () => {
    if (!user) return <Navigate to="/login" />;

    switch (user.role) {
      case 'admin':
        return <Navigate to="/admin" />;
      case 'driver':
        return <Navigate to="/driver" />;
      case 'customer':
        return <Navigate to="/customer" />;
      default:
        return <Navigate to="/login" />;
    }
  };

  return (
    <Router>
      <Routes>
        <Route path="/login" element={user ? getDashboard() : <Login />} />
        <Route path="/register" element={user ? getDashboard() : <Register />} />
        
        <Route
          path="/admin"
          element={
            <PrivateRoute allowedRoles={['admin']}>
              <AdminDashboard />
            </PrivateRoute>
          }
        />
        
        <Route
          path="/driver"
          element={
            <PrivateRoute allowedRoles={['driver']}>
              <DriverDashboard />
            </PrivateRoute>
          }
        />
        
        <Route
          path="/customer"
          element={
            <PrivateRoute allowedRoles={['customer']}>
              <CustomerDashboard />
            </PrivateRoute>
          }
        />
        
        <Route
          path="/track/:id"
          element={
            <PrivateRoute allowedRoles={['admin', 'driver', 'customer']}>
              <TrackingPage />
            </PrivateRoute>
          }
        />
        
        <Route path="/" element={getDashboard()} />
      </Routes>
    </Router>
  );
}

export default App;
