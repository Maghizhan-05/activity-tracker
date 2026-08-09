/**
 * Hand-written Supabase schema types (kept in sync with supabase/migrations).
 * Enough for typed inserts/updates/selects without pulling the Supabase CLI.
 */
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          role: "admin" | "resource";
          is_active: boolean;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          role?: "admin" | "resource";
          is_active?: boolean;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["profiles"]["Insert"]>;
        Relationships: [];
      };
      clients: {
        Row: {
          id: string;
          name: string;
          description: string | null;
          is_active: boolean;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          name: string;
          description?: string | null;
          is_active?: boolean;
          created_by?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["clients"]["Insert"]>;
        Relationships: [];
      };
      activities: {
        Row: {
          id: string;
          user_id: string;
          client_id: string;
          activity_date: string;
          hours_worked: number;
          description: string;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          client_id: string;
          activity_date: string;
          hours_worked: number;
          description: string;
          created_at?: string;
          updated_at?: string;
        };
        Update: Partial<Database["public"]["Tables"]["activities"]["Insert"]>;
        Relationships: [];
      };
      manager_resources: {
        Row: {
          id: string;
          manager_id: string;
          resource_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          manager_id: string;
          resource_id: string;
          created_at?: string;
        };
        Update: Partial<
          Database["public"]["Tables"]["manager_resources"]["Insert"]
        >;
        Relationships: [];
      };
      reminder_logs: {
        Row: {
          id: string;
          user_id: string;
          reminder_date: string;
          email: string;
          sent_at: string;
          status: "sent" | "failed" | "skipped";
          error_message: string | null;
        };
        Insert: {
          id?: string;
          user_id: string;
          reminder_date: string;
          email: string;
          sent_at?: string;
          status: "sent" | "failed" | "skipped";
          error_message?: string | null;
        };
        Update: Partial<
          Database["public"]["Tables"]["reminder_logs"]["Insert"]
        >;
        Relationships: [];
      };
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: {
      user_role: "admin" | "resource";
      reminder_status: "sent" | "failed" | "skipped";
    };
    CompositeTypes: Record<never, never>;
  };
}
