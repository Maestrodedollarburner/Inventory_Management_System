export type UserRole = 'admin' | 'manager' | 'staff';

export interface User {
  _id: string;
  name: string;
  email: string;
  role: UserRole;
  avatar?: string;
  department?: string;
  isActive?: boolean;
  isEmailVerified?: boolean;
  manager?: string | User;
  lastLogin?: string;
  createdAt?: string;
}

export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'overdue';
export type TaskPriority = 'low' | 'medium' | 'high' | 'urgent';

export interface Task {
  _id: string;
  title: string;
  description: string;
  status: TaskStatus;
  priority: TaskPriority;
  progress: number;
  deadline?: string;
  assignedTo?: User;
  assignedBy?: User;
  project: string;
  tags: string[];
  attachments?: Attachment[];
  completedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Attachment {
  _id: string;
  filename: string;
  originalName: string;
  mimeType: string;
  size: number;
  url: string;
  uploadedBy?: User;
}

export interface TaskComment {
  _id: string;
  task: string;
  author: User;
  content: string;
  createdAt: string;
}

export interface Category {
  _id: string;
  name: string;
  description?: string;
  color: string;
}

export interface Supplier {
  _id: string;
  name: string;
  contactPerson?: string;
  email?: string;
  phone?: string;
  address?: string;
}

export interface InventoryItem {
  _id: string;
  name: string;
  sku: string;
  barcode?: string;
  description?: string;
  category?: Category;
  supplier?: Supplier;
  quantity: number;
  unit: string;
  unitPrice: number;
  lowStockThreshold: number;
  location?: string;
  image?: string;
  isLowStock?: boolean;
  lastRestocked?: string;
  createdAt: string;
}

export interface StockMovement {
  _id: string;
  item: InventoryItem | string;
  type: 'in' | 'out' | 'adjustment';
  quantity: number;
  previousQuantity: number;
  newQuantity: number;
  reason?: string;
  reference?: string;
  performedBy: User;
  createdAt: string;
}

export interface Notification {
  _id: string;
  type: string;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ActivityLog {
  _id: string;
  user?: User;
  action: string;
  entity: string;
  entityId?: string;
  details?: Record<string, unknown>;
  createdAt: string;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  pages: number;
}

export interface DashboardData {
  users: { total: number };
  tasks: {
    total: number;
    pending: number;
    inProgress: number;
    completed: number;
    overdue: number;
  };
  inventory: {
    totalItems: number;
    lowStockItems: number;
    totalValue: number;
  };
  recentActivities: ActivityLog[];
  notifications: Notification[];
  unreadCount: number;
  charts: {
    taskTrend: { _id: string; count: number }[];
    weeklyTasks: { _id: string; created: number }[];
    inventoryTrend: { totalQuantity: number };
  };
}

export interface AppSettings {
  companyName: string;
  companyEmail: string;
  timezone: string;
  dateFormat: string;
  lowStockAlertEnabled: boolean;
  emailNotificationsEnabled: boolean;
  taskOverdueCheckInterval: number;
  defaultLowStockThreshold: number;
  theme: string;
}
