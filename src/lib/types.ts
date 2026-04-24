// ============================================================
// FERRETERÍA ERP - TypeScript Types
// Matching Prisma models for the entire application
// ============================================================

// --- User ---
export interface User {
  id: string;
  email: string;
  name: string;
  role: 'admin' | 'vendedor' | 'cliente';
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

// --- Category ---
export interface Category {
  id: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  products?: Product[];
  productCount?: number;
  _count?: {
    products: number;
  };
}

// --- Product ---
export interface Product {
  id: string;
  sku: string;
  name: string;
  description: string | null;
  imageUrl: string | null;
  categoryId: string;
  purchasePrice: number;
  salePrice: number;
  stock: number;
  minStock: number;
  unit: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  category?: Category;
  orderItems?: OrderItem[];
  stockMovements?: StockMovement[];
  warehouseStocks?: WarehouseStock[];
}

// --- Warehouse ---
export interface Warehouse {
  id: string;
  name: string;
  description: string | null;
  location: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

// --- WarehouseStock ---
export interface WarehouseStock {
  id: string;
  productId: string;
  warehouseId: string;
  stock: number;
  warehouse?: Warehouse;
  product?: Product;
}

// --- Stock Movement ---
export interface StockMovement {
  id: string;
  productId: string;
  type: 'entry' | 'exit' | 'adjustment';
  quantity: number;
  reason: string | null;
  reference: string | null;
  userId: string;
  warehouseId: string | null;
  createdAt: string;
  product?: Product;
  user?: User;
  warehouse?: Warehouse;
}

// --- Client ---
export interface Client {
  id: string;
  type: 'natural' | 'juridica';
  documentType: 'cedula' | 'ruc' | 'pasaporte';
  documentNumber: string;
  name: string;
  tradeName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  taxRate: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  orders?: Order[];
  invoices?: Invoice[];
}

// --- Supplier ---
export interface Supplier {
  id: string;
  type: 'natural' | 'juridica';
  documentType: 'cedula' | 'ruc' | 'pasaporte';
  documentNumber: string;
  name: string;
  tradeName: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  city: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

// --- Order ---
export interface Order {
  id: string;
  orderNumber: string;
  clientId: string;
  userId: string;
  status: 'pending' | 'confirmed' | 'invoiced' | 'cancelled';
  subtotal: number;
  tax: number;
  total: number;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  client?: Client;
  user?: User;
  items?: OrderItem[];
  invoice?: Invoice;
}

// --- Order Item ---
export interface OrderItem {
  id: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  subtotal: number;
  tax: number;
  total: number;
  order?: Order;
  product?: Product;
}

// --- Invoice ---
export interface Invoice {
  id: string;
  invoiceNumber: string;
  orderId: string;
  clientId: string;
  accessKey: string | null;
  environment: 'pruebas' | 'producción';
  emissionType: 'normal' | 'contingencia';
  xmlContent: string | null;
  jsonContent: string | null;
  signature: string | null;
  sriStatus: 'pending' | 'signed' | 'sent' | 'authorized' | 'rejected' | 'not_returned';
  sriAuthNumber: string | null;
  sriAuthDate: string | null;
  sriMessages: string | null;
  issueDate: string;
  createdAt: string;
  updatedAt: string;
  order?: Order;
  client?: Client;
}

// --- Dashboard Stats ---
export interface DashboardStats {
  totalProducts: number;
  lowStockCount: number;
  totalClients: number;
  todaySales: number;
  monthSales: number;
  todayOrderCount: number;
  monthOrderCount: number;
  pendingOrders: number;
  pendingInvoices: number;
  recentOrders: Order[];
  lowStockProducts: Product[];
  monthlyData: MonthlySalesData[];
}

export interface MonthlySalesData {
  month: string;
  total: number;
  subtotal: number;
  tax: number;
  orderCount: number;
}

// --- Navigation ---
export type ModuleName = 'dashboard' | 'inventory' | 'clients' | 'suppliers' | 'sales' | 'billing' | 'users';
