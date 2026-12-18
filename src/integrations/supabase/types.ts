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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      ai_insights: {
        Row: {
          best_time: string | null
          created_at: string
          date: string
          id: string
          insight_text: string
          recommendations: Json
          user_id: string
        }
        Insert: {
          best_time?: string | null
          created_at?: string
          date?: string
          id?: string
          insight_text: string
          recommendations?: Json
          user_id: string
        }
        Update: {
          best_time?: string | null
          created_at?: string
          date?: string
          id?: string
          insight_text?: string
          recommendations?: Json
          user_id?: string
        }
        Relationships: []
      }
      blocked_apps: {
        Row: {
          active: boolean
          app_identifier: string
          created_at: string
          icon: string | null
          id: string
          label: string
          user_id: string
        }
        Insert: {
          active?: boolean
          app_identifier: string
          created_at?: string
          icon?: string | null
          id?: string
          label: string
          user_id: string
        }
        Update: {
          active?: boolean
          app_identifier?: string
          created_at?: string
          icon?: string | null
          id?: string
          label?: string
          user_id?: string
        }
        Relationships: []
      }
      focus_goals: {
        Row: {
          created_at: string
          date: string
          id: string
          target_minutes: number
          tasks_target: number
          user_id: string
          weekly_target_minutes: number
        }
        Insert: {
          created_at?: string
          date?: string
          id?: string
          target_minutes?: number
          tasks_target?: number
          user_id: string
          weekly_target_minutes?: number
        }
        Update: {
          created_at?: string
          date?: string
          id?: string
          target_minutes?: number
          tasks_target?: number
          user_id?: string
          weekly_target_minutes?: number
        }
        Relationships: []
      }
      focus_sessions: {
        Row: {
          study_source: string
          subject: string
          topic: string
          confidence: number | null
          ambient_sound: string | null
          beats_preset: string | null
          break_duration: number
          completed: boolean | null
          created_at: string
          cycles_completed: number
          cycles_target: number
          focus_duration: number
          id: string
          lofi_used: boolean | null
          mode: string | null
          paused_seconds: number | null
          preset_name: string | null
          strict_mode: boolean | null
          user_id: string | null
        }
        Insert: {
          study_source?: string
          subject?: string
          topic?: string
          confidence?: number | null
          ambient_sound?: string | null
          beats_preset?: string | null
          break_duration: number
          completed?: boolean | null
          created_at?: string
          cycles_completed?: number
          cycles_target: number
          focus_duration: number
          id?: string
          lofi_used?: boolean | null
          mode?: string | null
          paused_seconds?: number | null
          preset_name?: string | null
          strict_mode?: boolean | null
          user_id?: string | null
        }
        Update: {
          study_source?: string
          subject?: string
          topic?: string
          confidence?: number | null
          ambient_sound?: string | null
          beats_preset?: string | null
          break_duration?: number
          completed?: boolean | null
          created_at?: string
          cycles_completed?: number
          cycles_target?: number
          focus_duration?: number
          id?: string
          lofi_used?: boolean | null
          mode?: string | null
          paused_seconds?: number | null
          preset_name?: string | null
          strict_mode?: boolean | null
          user_id?: string | null
        }
        Relationships: []
      }
      music_library: {
        Row: {
          id: string
          saved: boolean
          track_id: string
          updated_at: string
          user_id: string
        }
        Insert: {
          id?: string
          saved?: boolean
          track_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          id?: string
          saved?: boolean
          track_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      push_tokens: {
        Row: {
          created_at: string
          id: string
          last_seen: string
          platform: string
          token: string
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          last_seen?: string
          platform: string
          token: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          last_seen?: string
          platform?: string
          token?: string
          user_id?: string
        }
        Relationships: []
      }
      lab_model_requests: {
        Row: { id: string; user_id: string; subject: string; model_name: string; created_at: string }
        Insert: { id?: string; user_id: string; subject: string; model_name: string; created_at?: string }
        Update: { id?: string; user_id?: string; subject?: string; model_name?: string; created_at?: string }
        Relationships: []
      }
      reviews: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          rating: number
          user_id: string
        }
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          rating: number
          user_id: string
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          rating?: number
          user_id?: string
        }
        Relationships: []
      }
      study_history: {
        Row: {
          bookmarked: boolean
          category: string | null
          content: string
          created_at: string
          id: string
          image_url: string | null
          language: string | null
          study_type: string
          topic: string
          user_id: string | null
        }
        Insert: {
          bookmarked?: boolean
          category?: string | null
          content: string
          created_at?: string
          id?: string
          image_url?: string | null
          language?: string | null
          study_type: string
          topic: string
          user_id?: string | null
        }
        Update: {
          bookmarked?: boolean
          category?: string | null
          content?: string
          created_at?: string
          id?: string
          image_url?: string | null
          language?: string | null
          study_type?: string
          topic?: string
          user_id?: string | null
        }
        Relationships: []
      }
      study_room_members: {
        Row: {
          display_name: string
          focus_minutes: number
          id: string
          joined_at: string
          last_seen_at: string
          room_id: string
          status: string
          user_id: string
        }
        Insert: {
          display_name: string
          focus_minutes?: number
          id?: string
          joined_at?: string
          last_seen_at?: string
          room_id: string
          status?: string
          user_id: string
        }
        Update: {
          display_name?: string
          focus_minutes?: number
          id?: string
          joined_at?: string
          last_seen_at?: string
          room_id?: string
          status?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "study_room_members_room_id_fkey"
            columns: ["room_id"]
            isOneToOne: false
            referencedRelation: "study_rooms"
            referencedColumns: ["id"]
          },
        ]
      }
      push_subscriptions: {
        Row: {id:string;user_id:string;endpoint:string;subscription:Json;created_at:string}
        Insert: {id?:string;user_id:string;endpoint:string;subscription:Json;created_at?:string}
        Update: {id?:string;user_id?:string;endpoint?:string;subscription?:Json;created_at?:string}
        Relationships: []
      }
      task_completions: {
        Row:{task_id:string;user_id:string;on_date:string;completed_at:string}
        Insert:{task_id:string;user_id:string;on_date:string;completed_at?:string}
        Update:{task_id?:string;user_id?:string;on_date?:string;completed_at?:string}
        Relationships:[]
      }
      notification_deliveries: {
        Row: {id:string;user_id:string;task_id:string;scheduled_for:string;kind:string;sent_at:string}
        Insert: {id?:string;user_id:string;task_id:string;scheduled_for:string;kind:string;sent_at?:string}
        Update: {id?:string;user_id?:string;task_id?:string;scheduled_for?:string;kind?:string;sent_at?:string}
        Relationships: []
      }
      study_rooms: {
        Row: {
          code: string
          created_at: string
          host_id: string
          id: string
          is_active: boolean
          visibility: "public" | "private"
          workspace: "student" | "teacher"
          mode: string
          name: string
          starts_at: string | null
          started_at: string | null
          target_minutes: number
        }
        Insert: {
          code: string
          created_at?: string
          host_id: string
          id?: string
          is_active?: boolean
          visibility?: "public" | "private"
          workspace?: "student" | "teacher"
          mode?: string
          name: string
          starts_at?: string | null
          started_at?: string | null
          target_minutes?: number
        }
        Update: {
          code?: string
          created_at?: string
          host_id?: string
          id?: string
          is_active?: boolean
          visibility?: "public" | "private"
          workspace?: "student" | "teacher"
          mode?: string
          name?: string
          starts_at?: string | null
          started_at?: string | null
          target_minutes?: number
        }
        Relationships: []
      }
      study_tracks: {
        Row: {
          created_at: string
          id: string
          sort_order: number
          source_type: string
          storage_path: string | null
          title: string
          url: string | null
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          sort_order?: number
          source_type: string
          storage_path?: string | null
          title: string
          url?: string | null
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          sort_order?: number
          source_type?: string
          storage_path?: string | null
          title?: string
          url?: string | null
          user_id?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          category: string | null
          completed: boolean
          created_at: string
          id: string
          repeat: string | null
          time: string | null
          title: string
          user_id: string | null
          scheduled_date: string
          recurrence_days: number[]
          recurrence_end: string | null
          reminder_enabled: boolean
          reminder_minutes_before: number
          updated_at: string
        }
        Insert: {
          category?: string | null
          completed?: boolean
          created_at?: string
          id?: string
          repeat?: string | null
          time?: string | null
          title: string
          user_id?: string | null
          scheduled_date?: string
          recurrence_days?: number[]
          recurrence_end?: string | null
          reminder_enabled?: boolean
          reminder_minutes_before?: number
          updated_at?: string
        }
        Update: {
          category?: string | null
          completed?: boolean
          created_at?: string
          id?: string
          repeat?: string | null
          time?: string | null
          title?: string
          user_id?: string | null
          scheduled_date?: string
          recurrence_days?: number[]
          recurrence_end?: string | null
          reminder_enabled?: boolean
          reminder_minutes_before?: number
          updated_at?: string
        }
        Relationships: []
      }
      student_profiles: {
        Row: {
          onboarding_complete: boolean | null
          user_id: string
          full_name: string
          username: string | null
          phone: string | null
          phone_verified: boolean
          education_level: string
          institution: string | null
          academic_board: string | null
          academic_subjects: string[] | null
          class_name: string | null
          stream: string | null
          bio: string | null
          your_way: string | null
          avatar_url: string | null
          avatar_in_meetings: boolean
          created_at: string
          updated_at: string
        }
        Insert: {
          onboarding_complete?: boolean | null
          user_id: string
          full_name?: string
          username?: string | null
          phone?: string | null
          phone_verified?: boolean
          education_level?: string
          institution?: string | null
          academic_board?: string | null
          academic_subjects?: string[] | null
          class_name?: string | null
          stream?: string | null
          bio?: string | null
          your_way?: string | null
          avatar_url?: string | null
          avatar_in_meetings?: boolean
          created_at?: string
          updated_at?: string
        }
        Update: {
          onboarding_complete?: boolean | null
          user_id?: string
          full_name?: string
          username?: string | null
          phone?: string | null
          phone_verified?: boolean
          education_level?: string
          institution?: string | null
          academic_board?: string | null
          academic_subjects?: string[] | null
          class_name?: string | null
          stream?: string | null
          bio?: string | null
          your_way?: string | null
          avatar_url?: string | null
          avatar_in_meetings?: boolean
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      study_daily_targets: {
        Row: {
          id: string
          user_id: string
          target_date: string
          target_minutes: number
          source: string
          created_at: string
        }
        Insert: {
          id?: string
          user_id: string
          target_date: string
          target_minutes: number
          source?: string
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          target_date?: string
          target_minutes?: number
          source?: string
          created_at?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Insert: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      user_stats: {
        Row: {
          block_during_focus: boolean
          created_at: string
          current_streak: number
          last_active_date: string | null
          level: number
          longest_streak: number
          updated_at: string
          user_id: string
          xp: number
        }
        Insert: {
          block_during_focus?: boolean
          created_at?: string
          current_streak?: number
          last_active_date?: string | null
          level?: number
          longest_streak?: number
          updated_at?: string
          user_id: string
          xp?: number
        }
        Update: {
          block_during_focus?: boolean
          created_at?: string
          current_streak?: number
          last_active_date?: string | null
          level?: number
          longest_streak?: number
          updated_at?: string
          user_id?: string
          xp?: number
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_room_member: {
        Args: { _room_id: string; _user_id: string }
        Returns: boolean
      }
      join_workspace_room: {
        Args: { _workspace: "student" | "teacher"; _code: string; _display_name?: string }
        Returns: { host: string; room_code: string; room_id: string; room_name: string }[]
      }
      list_workspace_rooms: {
        Args: { _workspace: "student" | "teacher" }
        Returns: { code: string; created_at: string; host_id: string; id: string; live_count: number; mode: string; name: string; target_minutes: number }[]
      }
      join_study_room: {
        Args: { _code: string; _display_name?: string }
        Returns: {
          host: string
          room_code: string
          room_id: string
          room_name: string
        }[]
      }
      list_all_reviews: {
        Args: never
        Returns: {
          comment: string
          created_at: string
          email: string
          id: string
          rating: number
          user_id: string
        }[]
      }
      list_live_rooms: {
        Args: never
        Returns: {
          code: string
          created_at: string
          host_id: string
          id: string
          live_count: number
          mode: string
          name: string
          target_minutes: number
        }[]
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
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
      app_role: ["admin", "moderator", "user"],
    },
  },
} as const
