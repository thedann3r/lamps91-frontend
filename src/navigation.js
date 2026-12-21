import {
  BarChart3, ClipboardList, FileCheck2, FileText, FolderKanban, Gauge,
  HandCoins, Package, ReceiptText, Settings, ShoppingCart, Truck, Users,
  Warehouse, Wrench,
} from "lucide-react";

const all = ["admin", "sales_officer", "finance_officer", "store_manager", "engineer"];
const sales = ["admin", "sales_officer"];
const finance = ["admin", "finance_officer"];
const store = ["admin", "store_manager"];

export const navigation = [
  { label: "Dashboard", path: "/", icon: Gauge, roles: all, group: "Workspace" },
  { label: "Customers", path: "/customers", endpoint: "/customers", icon: Users, roles: sales, group: "Sales" },
  { label: "Quotations", path: "/quotations", endpoint: "/quotations", icon: FileText, roles: sales, group: "Sales" },
  { label: "Sales orders", path: "/salesorders", endpoint: "/salesorders", icon: ShoppingCart, roles: sales, group: "Sales" },
  { label: "Client LPOs", path: "/client-lpos", endpoint: "/client-lpos", icon: FileCheck2, roles: sales, group: "Sales" },
  { label: "Invoices", path: "/invoices", endpoint: "/invoices", icon: ReceiptText, roles: finance, group: "Finance" },
  { label: "Receipts", path: "/receipts", endpoint: "/receipts", icon: HandCoins, roles: finance, group: "Finance" },
  { label: "Supplier invoices", path: "/supplier-invoices", endpoint: "/supplier-invoices", icon: FileText, roles: finance, group: "Finance" },
  { label: "Supplier payments", path: "/supplier-payments", endpoint: "/supplier-payments", icon: HandCoins, roles: finance, group: "Finance" },
  { label: "Products", path: "/products", endpoint: "/products", icon: Package, roles: store, group: "Procurement" },
  { label: "Suppliers", path: "/suppliers", endpoint: "/suppliers", icon: Truck, roles: store, group: "Procurement" },
  { label: "Purchase orders", path: "/purchaseorders", endpoint: "/purchaseorders", icon: ClipboardList, roles: store, group: "Procurement" },
  { label: "Stock transactions", path: "/stocktransactions", endpoint: "/stocktransactions", icon: Warehouse, roles: store, group: "Procurement" },
  { label: "Requisitions", path: "/requisitions", endpoint: "/requisitions", icon: ClipboardList, roles: ["admin", "engineer", "store_manager"], group: "Procurement" },
  { label: "Projects", path: "/projects", endpoint: "/projects", icon: FolderKanban, roles: ["admin", "engineer"], group: "Operations" },
  { label: "Reports", path: "/reports", icon: BarChart3, roles: finance, group: "Administration" },
  { label: "Users", path: "/users", endpoint: "/users", icon: Wrench, roles: ["admin"], group: "Administration" },
  { label: "Settings", path: "/settings", icon: Settings, roles: ["admin"], group: "Administration" },
];

export function roleLabel(role) {
  return (role || "").split("_").map((part) => part.charAt(0).toUpperCase() + part.slice(1)).join(" ");
}
