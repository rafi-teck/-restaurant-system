import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AuthProvider, useAuth } from "./api/AuthContext";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Kitchen from "./pages/Kitchen";
import CustomerOrder from "./pages/CustomerOrder";
import "./styles.css";

function ProtectedRoute({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/login" replace />;
  return children;
}

function Root() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          {/* Customer-facing: opened by scanning the QR code on the table, no login */}
          <Route path="/order/:qrToken" element={<CustomerOrder />} />

          {/* Staff login */}
          <Route path="/login" element={<Login />} />

          {/* Owner / Manager dashboard: menu, tables, users, live orders */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute roles={["OWNER", "MANAGER"]}>
                <Dashboard />
              </ProtectedRoute>
            }
          />

          {/* Kitchen display: live order queue, update status */}
          <Route
            path="/kitchen"
            element={
              <ProtectedRoute roles={["OWNER", "MANAGER", "KITCHEN"]}>
                <Kitchen />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<Root />);
