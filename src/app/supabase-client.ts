import { createClient } from '@supabase/supabase-js';
import { environment } from '../environments/environment';

export const supabase = environment.supabaseUrl && environment.supabaseAnonKey
  ? createClient(environment.supabaseUrl, environment.supabaseAnonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    })
  : null;
