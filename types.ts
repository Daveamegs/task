
export enum UserRole {
  SUPER_ADMIN = 'Super Admin',
  ADMIN = 'Admin',
  MANAGER = 'Manager',
  AGENT = 'Agent',
  CLIENT = 'Client'
}

export enum TaskStatus {
  DRAFT = 'Draft',
  SUBMITTED = 'Submitted',
  PENDING_INVOICE = 'Pending Invoice',
  INVOICED = 'Invoiced',
  PAYMENT_PENDING = 'Payment Pending',
  PAID = 'Paid',
  ASSIGNED = 'Assigned',
  IN_PROGRESS = 'In Progress',
  AWAITING_REPORT = 'Awaiting Report',
  COMPLETED = 'Completed',
  CLOSED = 'Closed'
}

export interface UserProfile {
  id: string;
  email: string;
  full_name: string;
  avatar_url?: string;
  role: UserRole;
  location?: string;
  status?: string;
  phone_number?: string;
  default_location?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Task {
  id: string;
  client_id: string;
  service_type: string;
  location: string;
  address?: string;
  instructions: string;
  status: TaskStatus;
  assigned_agent_id?: string;
  decline_reason?: string;
  suggested_actions?: string[];
  created_at: string;
}

export interface Invoice {
  id: string;
  task_id: string;
  client_id?: string;
  amount: number;
  base_fee?: number;
  logistics_fee?: number;
  admin_note?: string;
  status: 'draft' | 'unpaid' | 'pending_payment' | 'overdue' | 'paid';
  issued_at: string;
  due_date?: string;
}

export interface ClientNotification {
  id: string;
  user_id: string;
  task_id?: string;
  title: string;
  message: string;
  type: string;
  is_read: boolean;
  created_at: string;
}

export interface Payment {
  id: string;
  invoice_id: string;
  client_id?: string;
  amount: number;
  method: string;
  status: 'pending' | 'verified' | 'rejected';
  proof_url?: string;
  reference?: string;
  confirmed_by?: string;
  confirmed_at?: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  created_at: string;
}

export interface Notification {
  id: string;
  title: string;
  description: string;
  type: string;
  target_role?: string;
  is_read: boolean;
  is_critical: boolean;
  created_at: string;
}

export interface TaskNote {
  id: string;
  task_id: string;
  user_id: string;
  content: string;
  created_at: string;
  profiles?: { full_name: string } | null;
}

export interface Report {
  id: string;
  task_id: string;
  content: string;
  file_urls: string[] | null;
  created_at: string;
}

export interface StatusHistoryEntry {
  id?: string;
  task_id: string;
  status: string;
  changed_by?: string;
  note?: string;
  created_at: string;
}

export interface ApprovalItem {
  id: string;
  title: string;
  type: 'Quote' | 'Expense' | 'Onboarding';
  priority: 'High' | 'Medium' | 'Low';
  description: string;
  amount?: number;
  task_id?: string;
  status: 'pending' | 'approved' | 'rejected';
  created_by?: string;
  reviewed_by?: string;
  created_at: string;
}
