import 'server-only';
import { createClient } from '@supabase/supabase-js';

type AdminDatabase = {
  public: {
    Tables: Record<string, never>;
    Views: Record<string, never>;
    Functions: {
      coin_purchase_credit_ready: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      credit_verified_coin_pack: {
        Args: {
          p_user_id: string;
          p_pack_key: string;
          p_reference: string;
          p_amount_kobo: number;
        };
        Returns: { balance: number; already_processed: boolean };
      };
    };
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
};

export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('Supabase service-role configuration is required for coin purchase crediting.');
  }

  return createClient<AdminDatabase>(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
