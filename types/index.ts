export type Role = "admin" | "resource";

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: Role;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  name: string;
  description: string | null;
  is_active: boolean;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface Activity {
  id: string;
  user_id: string;
  client_id: string;
  activity_date: string; // yyyy-MM-dd
  hours_worked: number;
  description: string;
  created_at: string;
  updated_at: string;
}

/** Activity joined with its client name, as returned to the UI. */
export interface ActivityWithClient extends Activity {
  client_name: string;
}

export interface ManagerResource {
  id: string;
  manager_id: string;
  resource_id: string;
  created_at: string;
}

export type ReminderStatus = "sent" | "failed" | "skipped";

export interface ReminderLog {
  id: string;
  user_id: string;
  reminder_date: string;
  email: string;
  sent_at: string;
  status: ReminderStatus;
  error_message: string | null;
}

export interface DashboardStats {
  totalHours: number;
  totalActivities: number;
  activeClients: number;
  avgHoursPerDay: number;
  mostWorkedClient: { name: string; hours: number } | null;
}

export interface ChartDatum {
  label: string;
  value: number;
  [key: string]: string | number;
}

export interface DashboardData {
  stats: DashboardStats;
  hoursByClient: ChartDatum[];
  hoursTrend: ChartDatum[];
  hoursDistribution: ChartDatum[];
  insights: Insight[];
}

export interface Insight {
  id: string;
  text: string;
  tone: "neutral" | "positive" | "info";
}

export interface ResourceSummary extends Profile {
  totalHours: number;
  totalActivities: number;
}

/** A resource row for the admin team-assignment picker. */
export interface AssignableResource {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  assigned: boolean;
}
