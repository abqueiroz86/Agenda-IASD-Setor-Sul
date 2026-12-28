import { environment } from '../environments/environment';

export type CalendarServiceType = 'saturday' | 'sunday' | 'wednesday' | 'other';
export interface CalendarEvent { id: string; summary: string; description: string; start: string; end: string; type: CalendarServiceType; }

export const googleCalendarRepository = {
  isConfigured: (): boolean => !!environment.googleCalendarId && !!environment.googleCalendarApiKey,

  async getEvent(serviceDate: string): Promise<CalendarEvent | null> {
    if (!this.isConfigured()) return null;
    const nextDate = new Date(`${serviceDate}T12:00:00-03:00`);
    nextDate.setDate(nextDate.getDate() + 1);
    const next = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(nextDate);
    return this.findEvent(new Date(`${serviceDate}T00:00:00-03:00`).toISOString(), new Date(`${next}T00:00:00-03:00`).toISOString(), '25');
  },

  async getNextEvent(): Promise<CalendarEvent | null> {
    if (!this.isConfigured()) return null;
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
    const nextYear = new Date(`${today}T12:00:00-03:00`);
    nextYear.setDate(nextYear.getDate() + 370);
    const max = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(nextYear);
    return this.findEvent(new Date().toISOString(), new Date(`${max}T00:00:00-03:00`).toISOString(), '250');
  },

  async listMonth(month: string): Promise<CalendarEvent[]> {
    if (!this.isConfigured()) return [];
    const [year, monthNumber] = month.split('-').map(Number);
    const nextMonthDate = new Date(year, monthNumber, 1, 12);
    const nextMonth = `${nextMonthDate.getFullYear()}-${String(nextMonthDate.getMonth() + 1).padStart(2, '0')}-01`;
    const timeMin = new Date(`${month}-01T00:00:00-03:00`).toISOString();
    const timeMax = new Date(`${nextMonth}T00:00:00-03:00`).toISOString();
    const params = new URLSearchParams({ key: environment.googleCalendarApiKey, timeMin, timeMax, timeZone: 'America/Sao_Paulo', singleEvents: 'true', orderBy: 'startTime', maxResults: '250' });
    const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(environment.googleCalendarId)}/events?${params}`);
    if (!response.ok) throw new Error(`Google Agenda respondeu ${response.status} ao carregar o mês.`);
    const payload = await response.json() as { items?: Array<{ id: string; summary?: string; description?: string; start?: { dateTime?: string; date?: string }; end?: { dateTime?: string; date?: string } }> };
    return (payload.items ?? []).map(item => {
      const start = item.start?.dateTime ?? item.start?.date ?? '';
      return { id: item.id, summary: item.summary ?? 'Culto', description: item.description ?? '', start, end: item.end?.dateTime ?? item.end?.date ?? '', type: this.getServiceType(item.summary ?? '', serviceDateFromEvent(start)) };
    });
  },

  async findEvent(timeMin: string, timeMax: string, maxResults: string): Promise<CalendarEvent | null> {
    const params = new URLSearchParams({
      key: environment.googleCalendarApiKey,
      timeMin,
      timeMax,
      timeZone: 'America/Sao_Paulo',
      singleEvents: 'true',
      orderBy: 'startTime',
      maxResults
    });
    const response = await fetch(`https://www.googleapis.com/calendar/v3/calendars/${encodeURIComponent(environment.googleCalendarId)}/events?${params}`);
    if (!response.ok) throw new Error(`Google Agenda respondeu ${response.status}. Confira a API key e o acesso público ao calendário.`);
    const payload = await response.json() as { items?: Array<{ id: string; summary?: string; description?: string; start?: { dateTime?: string; date?: string }; end?: { dateTime?: string; date?: string } }> };
    const candidate = (payload.items ?? []).find(item => /culto|adoração|adoracao|escola sabatina/i.test(item.summary ?? ''));
    if (!candidate) return null;
    const summary = candidate.summary ?? 'Culto';
    return {
      id: candidate.id,
      summary,
      description: candidate.description ?? '',
      start: candidate.start?.dateTime ?? candidate.start?.date ?? '',
      end: candidate.end?.dateTime ?? candidate.end?.date ?? '',
      type: this.getServiceType(summary, serviceDateFromEvent(candidate.start?.dateTime ?? candidate.start?.date ?? ''))
    };
  },

  getServiceType(summary: string, date: string): CalendarServiceType {
    const value = summary.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    if (/sabado|sabbath/.test(value)) return 'saturday';
    if (/domingo|sunday/.test(value)) return 'sunday';
    if (/quarta|wednesday/.test(value)) return 'wednesday';
    const weekday = new Date(`${date}T12:00:00-03:00`).getDay();
    return weekday === 6 ? 'saturday' : weekday === 0 ? 'sunday' : weekday === 3 ? 'wednesday' : 'other';
  }
};

function serviceDateFromEvent(value: string): string {
  return value.includes('T')
    ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(value))
    : value;
}
