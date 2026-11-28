import { Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import AppLayout from "./layouts/AppLayout.jsx";
import Login from "./pages/Login.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import Datasets from "./pages/Datasets.jsx";
import Customers from "./pages/Customers.jsx";
import Segmentation from "./pages/Segmentation.jsx";
import Predict from "./pages/Predict.jsx";
import Models from "./pages/Models.jsx";
import Settings from "./pages/Settings.jsx";

function Private({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="p-8 text-muted">Loading…</p>;
  return user ? children : <Navigate to="/login" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<Private><AppLayout /></Private>}>
        <Route index element={<Dashboard />} />
        <Route path="data" element={<Datasets />} />
        <Route path="customers" element={<Customers />} />
        <Route path="segments" element={<Segmentation />} />
        <Route path="churn" element={<Predict type="churn" />} />
        <Route path="clv" element={<Predict type="clv" />} />
        <Route path="purchase" element={<Predict type="purchase" />} />
        <Route path="models" element={<Models />} />
        <Route path="settings" element={<Settings />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
