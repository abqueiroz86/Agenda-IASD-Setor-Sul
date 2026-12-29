import { supabase } from './supabase-client';

export type ServiceType = 'saturday' | 'sunday' | 'wednesday' | 'other';
export interface PlanItem { time?: string; title: string; detail?: string; icon: string; kind?: 'feature'; }
export interface ServicePlan { id: string; type: ServiceType; label: string; title: string; time: string; items: PlanItem[]; }
export interface ServiceRecord { id: string; service_date: string; service_type: ServiceType; title: string; description: string | null; ancient_name: string | null; preacher_name: string | null; starts_at: string | null; ends_at: string | null; items: PlanItem[]; google_event_id: string | null; }

export const programRepository = {
  isConfigured: (): boolean => supabase !== null,

  async listTemplates(): Promise<ServicePlan[]> {
    if (!supabase) return [];
    const { data, error } = await supabase.from('service_templates')
      .select('id, service_type, label, title, starts_at, ends_at, items')
      .eq('active', true).order('sort_order');
    if (error) throw error;
    return (data ?? []).map((row) => ({
      id: row.id, type: row.service_type as ServiceType, label: row.label, title: row.title,
      time: row.starts_at && row.ends_at ? `${row.starts_at.slice(0, 5)} – ${row.ends_at.slice(0, 5)}` : '',
      items: row.items as PlanItem[]
    }));
  },

  async getService(serviceDate: string): Promise<ServiceRecord | null> {
    if (!supabase) return null;
    const { data, error } = await supabase.from('services').select('*').eq('service_date', serviceDate).maybeSingle();
    if (error) throw error;
    return data as ServiceRecord | null;
  },

  async listServices(startDate: string, endDate: string): Promise<ServiceRecord[]> {
    if (!supabase) return [];
    const { data, error } = await supabase.from('services').select('*').gte('service_date', startDate).lte('service_date', endDate).order('service_date');
    if (error) throw error;
    return (data ?? []) as ServiceRecord[];
  },

  async saveService(record: Partial<ServiceRecord> & Pick<ServiceRecord, 'service_date' | 'service_type' | 'title' | 'items'>): Promise<ServiceRecord> {
    if (!supabase) throw new Error('Configure o Supabase em src/environments/environment.ts.');
    const { data, error } = await supabase.from('services').upsert(record, { onConflict: 'service_date' }).select().single();
    if (error) throw error;
    return data as ServiceRecord;
  },

  async signInWithEmail(email: string): Promise<void> {
    if (!supabase) throw new Error('Configure o Supabase em src/environments/environment.ts.');
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim().toLowerCase(),
      options: { shouldCreateUser: false }
    });
    if (error) throw error;
  },

  async verifyEmailCode(email: string, token: string): Promise<void> {
    if (!supabase) throw new Error('Configure o Supabase em src/environments/environment.ts.');
    const { error } = await supabase.auth.verifyOtp({
      email: email.trim().toLowerCase(),
      token: token.trim(),
      type: 'email'
    });
    if (error) throw error;
  },

  async signOut(): Promise<void> {
    if (!supabase) return;
    const { error } = await supabase.auth.signOut();
    if (error) throw error;
  }
};
