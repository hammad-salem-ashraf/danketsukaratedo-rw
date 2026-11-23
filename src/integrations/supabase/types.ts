export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      athletes: {
        Row: {
          belt_rank: string
          coach_id: string | null
          created_at: string
          date_of_birth: string | null
          email: string | null
          full_name: string
          gender: string | null
          id: string
          joined_on: string
          membership_no: string
          membership_status: string
          parent_id: string | null
          phone: string | null
          program_id: string | null
          user_id: string | null
        }
        Insert: {
          belt_rank?: string
          coach_id?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          full_name: string
          gender?: string | null
          id?: string
          joined_on?: string
          membership_no?: string
          membership_status?: string
          parent_id?: string | null
          phone?: string | null
          program_id?: string | null
          user_id?: string | null
        }
        Update: {
          belt_rank?: string
          coach_id?: string | null
          created_at?: string
          date_of_birth?: string | null
          email?: string | null
          full_name?: string
          gender?: string | null
          id?: string
          joined_on?: string
          membership_no?: string
          membership_status?: string
          parent_id?: string | null
          phone?: string | null
          program_id?: string | null
          user_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "athletes_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "coaches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "athletes_parent_id_fkey"
            columns: ["parent_id"]
            isOneToOne: false
            referencedRelation: "parents"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "athletes_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      attendance: {
        Row: {
          athlete_id: string
          id: string
          note: string | null
          recorded_at: string
          recorded_by: string | null
          session_id: string
          status: string
        }
        Insert: {
          athlete_id: string
          id?: string
          note?: string | null
          recorded_at?: string
          recorded_by?: string | null
          session_id: string
          status?: string
        }
        Update: {
          athlete_id?: string
          id?: string
          note?: string | null
          recorded_at?: string
          recorded_by?: string | null
          session_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "attendance_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "attendance_session_id_fkey"
            columns: ["session_id"]
            isOneToOne: false
            referencedRelation: "training_sessions"
            referencedColumns: ["id"]
          },
        ]
      }
      coaches: {
        Row: {
          belt_rank: string
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
          qualifications: string | null
          specialization: string | null
          status: string
          user_id: string | null
          years_experience: number
        }
        Insert: {
          belt_rank?: string
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          phone?: string | null
          qualifications?: string | null
          specialization?: string | null
          status?: string
          user_id?: string | null
          years_experience?: number
        }
        Update: {
          belt_rank?: string
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          qualifications?: string | null
          specialization?: string | null
          status?: string
          user_id?: string | null
          years_experience?: number
        }
        Relationships: []
      }
      fee_types: {
        Row: {
          amount: number
          category: string
          created_at: string
          id: string
          name: string
        }
        Insert: {
          amount?: number
          category?: string
          created_at?: string
          id?: string
          name: string
        }
        Update: {
          amount?: number
          category?: string
          created_at?: string
          id?: string
          name?: string
        }
        Relationships: []
      }
      parents: {
        Row: {
          address: string | null
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
          user_id: string | null
        }
        Insert: {
          address?: string | null
          created_at?: string
          email?: string | null
          full_name: string
          id?: string
          phone?: string | null
          user_id?: string | null
        }
        Update: {
          address?: string | null
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      payments: {
        Row: {
          amount: number
          athlete_id: string
          created_at: string
          due_date: string | null
          fee_type_id: string | null
          id: string
          method: string
          note: string | null
          paid_on: string | null
          receipt_no: string | null
          status: string
        }
        Insert: {
          amount: number
          athlete_id: string
          created_at?: string
          due_date?: string | null
          fee_type_id?: string | null
          id?: string
          method?: string
          note?: string | null
          paid_on?: string | null
          receipt_no?: string | null
          status?: string
        }
        Update: {
          amount?: number
          athlete_id?: string
          created_at?: string
          due_date?: string | null
          fee_type_id?: string | null
          id?: string
          method?: string
          note?: string | null
          paid_on?: string | null
          receipt_no?: string | null
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "payments_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "payments_fee_type_id_fkey"
            columns: ["fee_type_id"]
            isOneToOne: false
            referencedRelation: "fee_types"
            referencedColumns: ["id"]
          },
        ]
      }
      performance_assessments: {
        Row: {
          assessed_on: string
          athlete_id: string
          coach_evaluation: string
          coach_id: string | null
          created_at: string
          created_by: string
          id: string
          improvement_areas: string
          milestone: string | null
          physical_development: string
          strengths: string
          technical_assessment: string
          training_performance: string
          updated_at: string
        }
        Insert: {
          assessed_on?: string
          athlete_id: string
          coach_evaluation: string
          coach_id?: string | null
          created_at?: string
          created_by?: string
          id?: string
          improvement_areas: string
          milestone?: string | null
          physical_development: string
          strengths: string
          technical_assessment: string
          training_performance: string
          updated_at?: string
        }
        Update: {
          assessed_on?: string
          athlete_id?: string
          coach_evaluation?: string
          coach_id?: string | null
          created_at?: string
          created_by?: string
          id?: string
          improvement_areas?: string
          milestone?: string | null
          physical_development?: string
          strengths?: string
          technical_assessment?: string
          training_performance?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "performance_assessments_athlete_id_fkey"
            columns: ["athlete_id"]
            isOneToOne: false
            referencedRelation: "athletes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "performance_assessments_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "coaches"
            referencedColumns: ["id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string | null
          full_name: string
          id: string
          phone: string | null
          requested_role: Database["public"]["Enums"]["app_role"]
          status: string
        }
        Insert: {
          created_at?: string
          email?: string | null
          full_name?: string
          id: string
          phone?: string | null
          requested_role?: Database["public"]["Enums"]["app_role"]
          status?: string
        }
        Update: {
          created_at?: string
          email?: string | null
          full_name?: string
          id?: string
          phone?: string | null
          requested_role?: Database["public"]["Enums"]["app_role"]
          status?: string
        }
        Relationships: []
      }
      programs: {
        Row: {
          age_group: string | null
          coach_id: string | null
          created_at: string
          description: string | null
          id: string
          level: string
          monthly_fee: number
          name: string
        }
        Insert: {
          age_group?: string | null
          coach_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          level?: string
          monthly_fee?: number
          name: string
        }
        Update: {
          age_group?: string | null
          coach_id?: string | null
          created_at?: string
          description?: string | null
          id?: string
          level?: string
          monthly_fee?: number
          name?: string
        }
        Relationships: [
          {
            foreignKeyName: "programs_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "coaches"
            referencedColumns: ["id"]
          },
        ]
      }
      training_sessions: {
        Row: {
          coach_id: string | null
          created_at: string
          end_time: string
          id: string
          location: string
          notes: string | null
          program_id: string | null
          session_date: string
          start_time: string
          status: string
          title: string
        }
        Insert: {
          coach_id?: string | null
          created_at?: string
          end_time: string
          id?: string
          location?: string
          notes?: string | null
          program_id?: string | null
          session_date: string
          start_time: string
          status?: string
          title: string
        }
        Update: {
          coach_id?: string | null
          created_at?: string
          end_time?: string
          id?: string
          location?: string
          notes?: string | null
          program_id?: string | null
          session_date?: string
          start_time?: string
          status?: string
          title?: string
        }
        Relationships: [
          {
            foreignKeyName: "training_sessions_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "coaches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "training_sessions_program_id_fkey"
            columns: ["program_id"]
            isOneToOne: false
            referencedRelation: "programs"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      can_see_athlete: { Args: { _athlete: string }; Returns: boolean }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      my_athlete_id: { Args: never; Returns: string }
      my_coach_id: { Args: never; Returns: string }
      my_parent_id: { Args: never; Returns: string }
    }
    Enums: {
      app_role: "admin" | "coach" | "athlete" | "parent"
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      app_role: ["admin", "coach", "athlete", "parent"],
    },
  },
} as const
