// Generated types placeholder. Run `yarn types:supabase` once Supabase project
// is linked to regenerate full types.

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          phone: string;
          nickname: string;
          avatar_url: string | null;
          trust_score: number;
          warning_count: number;
          status: 'active' | 'suspended' | 'banned';
          suspended_until: string | null;
          expo_push_token: string | null;
          last_location: unknown | null;
          last_seen_at: string | null;
          notify_radius_m: 0 | 500 | 1000 | 3000 | 5000;
          created_at: string | null;
        };
        Insert: Partial<Database['public']['Tables']['profiles']['Row']> & {
          id: string;
          phone: string;
          nickname: string;
        };
        Update: Partial<Database['public']['Tables']['profiles']['Row']>;
        Relationships: [];
      };
      posts: {
        Row: {
          id: string;
          host_id: string;
          title: string;
          body: string;
          location: unknown;
          radius_m: 500 | 1000 | 3000 | 5000;
          meeting_place: string;
          meeting_point: unknown | null;
          meet_at: string;
          max_participants: number;
          status: 'open' | 'closed' | 'completed' | 'cancelled';
          wait_minutes: number;
          created_at: string | null;
          closed_at: string | null;
        };
        Insert: Omit<
          Database['public']['Tables']['posts']['Row'],
          'id' | 'created_at' | 'closed_at' | 'status'
        > & { id?: string; status?: 'open' | 'closed' | 'completed' | 'cancelled' };
        Update: Partial<Database['public']['Tables']['posts']['Row']>;
        Relationships: [];
      };
      participations: {
        Row: {
          id: string;
          post_id: string;
          user_id: string;
          status: 'raised' | 'selected' | 'rejected' | 'no_show' | 'attended';
          message: string | null;
          created_at: string | null;
          decided_at: string | null;
        };
        Insert: Partial<Database['public']['Tables']['participations']['Row']> & {
          post_id: string;
          user_id: string;
        };
        Update: Partial<Database['public']['Tables']['participations']['Row']>;
        Relationships: [];
      };
      chat_rooms: {
        Row: { id: string; post_id: string; created_at: string | null };
        Insert: { id?: string; post_id: string };
        Update: Partial<Database['public']['Tables']['chat_rooms']['Row']>;
        Relationships: [];
      };
      room_members: {
        Row: {
          room_id: string;
          user_id: string;
          role: 'host' | 'participant';
          joined_at: string | null;
        };
        Insert: {
          room_id: string;
          user_id: string;
          role: 'host' | 'participant';
        };
        Update: Partial<Database['public']['Tables']['room_members']['Row']>;
        Relationships: [];
      };
      messages: {
        Row: {
          id: string;
          room_id: string;
          sender_id: string;
          body: string;
          created_at: string | null;
        };
        Insert: {
          id?: string;
          room_id: string;
          sender_id: string;
          body: string;
        };
        Update: Partial<Database['public']['Tables']['messages']['Row']>;
        Relationships: [];
      };
      warnings: {
        Row: {
          id: string;
          post_id: string;
          target_id: string;
          issuer_id: string;
          reason: string;
          created_at: string | null;
        };
        Insert: {
          post_id: string;
          target_id: string;
          issuer_id: string;
          reason: string;
        };
        Update: Partial<Database['public']['Tables']['warnings']['Row']>;
        Relationships: [];
      };
      reviews: {
        Row: {
          id: string;
          post_id: string;
          reviewer_id: string;
          target_id: string;
          rating: number;
          comment: string | null;
          created_at: string | null;
        };
        Insert: {
          post_id: string;
          reviewer_id: string;
          target_id: string;
          rating: number;
          comment?: string | null;
        };
        Update: Partial<Database['public']['Tables']['reviews']['Row']>;
        Relationships: [];
      };
    };
    Views: {
      public_profiles: {
        Row: {
          id: string;
          nickname: string;
          avatar_url: string | null;
          trust_score: number;
          warning_count: number;
          status: 'active' | 'suspended' | 'banned';
          created_at: string | null;
        };
      };
    };
    Functions: {
      posts_nearby: {
        Args: { lng: number; lat: number; max_radius_m?: number };
        Returns: Database['public']['Tables']['posts']['Row'][];
      };
      raise_hand: {
        Args: {
          target_post_id: string;
          lng: number;
          lat: number;
          note?: string | null;
        };
        Returns: Database['public']['Tables']['participations']['Row'];
      };
      decide_participant: {
        Args: {
          participation_id: string;
          decision: 'selected' | 'rejected';
        };
        Returns: Database['public']['Tables']['participations']['Row'];
      };
      close_post: {
        Args: {
          target_post_id: string;
          final_status?: 'closed' | 'completed' | 'cancelled';
        };
        Returns: Database['public']['Tables']['posts']['Row'];
      };
    };
    Enums: {
      post_status: 'open' | 'closed' | 'completed' | 'cancelled';
      participation_status: 'raised' | 'selected' | 'rejected' | 'no_show' | 'attended';
      user_status: 'active' | 'suspended' | 'banned';
    };
  };
};
