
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
}

export interface Task {
  id: string;
  client_id: string;
  service_type: string;
  location: string;
  instructions: string;
  status: TaskStatus;
  created_at: string;
}

export interface Invoice {
  id: string;
  task_id: string;
  amount: number;
  status: 'paid' | 'unpaid';
  issued_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  action: string;
  entity_type: string;
  entity_id: string;
  created_at: string;
}
