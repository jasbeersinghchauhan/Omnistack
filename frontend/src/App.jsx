import { BrowserRouter, Routes, Route, Navigate } from "react-router";
import { AuthProvider } from "./context/AuthContext";
import ProtectedRoute from "./components/ProtectedRoute";
import Navbar from "./components/Navbar";
import Login from "./pages/Login";
import Register from "./pages/Register";
import VerifyEmail from "./pages/VerifyEmail";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";

function PlaceholderView({ title, subtitle }) {
  return (
    <div className="mx-auto max-w-5xl px-4 py-12 text-red-950">
      <div className="rounded-2xl border border-red-200 bg-white p-8 shadow-sm shadow-red-950/5">
        <h1 className="text-2xl font-bold text-red-950">{title}</h1>
        <p className="mt-2 text-sm text-red-700">{subtitle}</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen bg-red-50 text-red-950">
          <Navbar />
          <Routes>
            <Route path="/" element={<Navigate to="/discover" replace />} />
            <Route
              path="/discover"
              element={
                <PlaceholderView
                  title="Hyperlocal Product Discovery"
                  subtitle="Piece 4 will wire PostGIS location search + Inventory Confidence Score ranking here."
                />
              }
            />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            <Route element={<ProtectedRoute allowedRoles={["seller", "admin"]} />}>
              <Route
                path="/seller"
                element={
                  <PlaceholderView
                    title="Seller Store & Inventory Hub"
                    subtitle="Piece 4 will wire store setup, open/closed presence, and stock management here."
                  />
                }
              />
            </Route>

            <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
              <Route
                path="/admin"
                element={
                  <PlaceholderView
                    title="Admin Centralized Catalog"
                    subtitle="Piece 4 will wire category/product management and seller catalog request approvals here."
                  />
                }
              />
            </Route>

            <Route
              path="/unauthorized"
              element={
                <PlaceholderView
                  title="403 — Access Denied"
                  subtitle="Your role does not have permission to view this page."
                />
              }
            />
          </Routes>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}