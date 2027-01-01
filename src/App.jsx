import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./authorization/AuthContext";
import { ForgotPasswordPage, LoginPage, ResetPasswordPage, SignupPage } from "./authorization/AuthScreen";
import MainLayout from "./MainLayout";
import Dashboard from "./dashboard/Dashboard";
import ResourcePage from "./modules/ResourcePage";
import ProductsPage from "./modules/ProductsPage";
import OverviewPage from "./modules/OverviewPage";
import CustomersPage from "./modules/CustomersPage";
import SuppliersPage from "./modules/SuppliersPage";
import PurchaseOrdersPage from "./modules/PurchaseOrdersPage";
import StockTransactionsPage from "./modules/StockTransactionsPage";
import RequisitionsPage from "./modules/RequisitionsPage";
import UsersPage from "./modules/UsersPage";
import { navigation } from "./navigation";

function ProtectedLayout() {
  const { user } = useAuth();
  return user ? <MainLayout /> : <Navigate to="/login" replace />;
}

function RolePage({ item }) {
  const { user } = useAuth();
  if (!item.roles.includes(user?.role)) return <Navigate to="/" replace />;
  if (item.path === "/products") return <ProductsPage />;
  if (item.path === "/reports") return <OverviewPage key="reports" type="reports" />;
  if (item.path === "/settings") return <OverviewPage key="settings" type="settings" />;
  if (item.path === "/users") return <UsersPage />;
  if (item.path === "/customers") return <CustomersPage />;
  if (item.path === "/suppliers") return <SuppliersPage />;
  if (item.path === "/purchaseorders") return <PurchaseOrdersPage />;
  if (item.path === "/stocktransactions") return <StockTransactionsPage />;
  if (item.path === "/requisitions") return <RequisitionsPage />;
  return <ResourcePage key={item.path} item={item} />;
}

export default function App() {
  return <BrowserRouter><AuthProvider>
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/signup" element={<SignupPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route element={<ProtectedLayout />}>
        <Route index element={<Dashboard />} />
        {navigation.filter((item) => item.path !== "/").map((item) =>
          <Route key={item.path} path={item.path} element={<RolePage item={item} />} />
        )}
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </AuthProvider></BrowserRouter>;
}
