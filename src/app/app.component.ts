import { ChangeDetectionStrategy, ChangeDetectorRef, Component } from '@angular/core';
import { programRepository } from './program.repository';
import { googleCalendarRepository } from './google-calendar.repository';

interface ProgramItem { time?: string; title: string; detail?: string; icon: string; kind?: 'feature'; }
interface ServicePlan { id: string; label: string; title: string; time: string; duration: string; items: ProgramItem[]; }
interface AgendaBlock { id: string; date: string; title: string; description: string; time: string; ancientName: string; preacherName: string; }
interface CalendarCell { date: string; day: number; inMonth: boolean; events: AgendaBlock[]; }

const saturdayPlan: ProgramItem[] = [
  { title: 'Equipe de louvor', detail: 'Marcelo, Álvaro filho e Isa · Instrumentistas: Alex', icon: '♫', kind: 'feature' },
  { time: '08:50', title: 'Louvores de prelúdio', detail: '32 — Brilha Jesus\n31 — Jesus, Tu és a minha vida\n41 — Chuva de Bênçãos', icon: '♪' },
  { title: 'Vinheta de abertura E.S.', detail: 'Abertura da Escola Sabatina', icon: 'play' },
  { time: '09:00 – 09:03', title: 'Boas-vindas', icon: 'plus' },
  { time: '09:04 – 09:07', title: 'Hino inicial (em pé)', detail: '301 — Toma, ó Deus, meu coração', icon: '♫' },
  { time: '09:08', title: 'Oração inicial (joelhos)', icon: '♡' },
  { time: '09:09 – 09:12', title: 'Informativo Mundial das Missões', detail: 'Telão', icon: '▤' },
  { time: '09:15 – 09:20', title: 'Introdução da lição', icon: '▤' },
  { time: '45 min', title: 'Recapitulação da lição nas classes', icon: '◷' },
  { time: '10:00 – 10:03', title: 'Agradecimentos', icon: '♡' },
  { time: '10:05 – 10:10', title: 'Mensagem musical', detail: 'Marcelo', icon: '♫' },
  { time: '10:11 – 10:14', title: 'Entrada das crianças', icon: 'plus' },
  { time: '10:15 – 10:17', title: 'Oração final (em pé)', icon: '♡' },
  { time: '10:18', title: 'Louvores de preparação para o culto', detail: '170 — Oh, que Belo Hino Deus me Deu\n212 — Bendita Segurança', icon: '♫' },
  { time: '10:32', title: 'Início do culto', detail: 'Doxologia\n“Tu és” — Ministério de Louvor, com entrada à plataforma\nOração de invocação — Pregador', icon: 'plus', kind: 'feature' },
  { time: '10:37', title: 'Boas-vindas', icon: 'plus' },
  { title: 'Hino inicial', detail: '314 — Se Ele não for o Primeiro', icon: '♫' },
  { time: '10:42', title: 'Oração intercessora', icon: '♡' },
  { time: '10:45', title: 'Provai e Vede e ofertas', icon: '♡' },
  { time: '10:50', title: 'Adoração infantil', detail: '5 minutos · 587 — Chegou a hora de adorar ao Senhor', icon: 'plus' },
  { time: '10:55', title: 'Mensagem musical', detail: 'Alex', icon: '♫' },
  { time: '11:00', title: 'Pregação', icon: '☼', kind: 'feature' },
  { time: '11:45', title: 'Hino final', detail: '132 — Pra quem nada tem', icon: '♫' },
  { time: '11:50', title: 'Oração final', icon: '♡' },
  { time: '11:55', title: 'Encerramento', detail: 'Saída da igreja', icon: 'plus' }
];

@Component({ selector: 'app-root', standalone: true, changeDetection: ChangeDetectionStrategy.OnPush, template: `
  <main class="page-shell">
    <header class="topbar"><a class="brand" href="#inicio" aria-label="IASD Setor Sul, início"><img class="brand-mark" src="logo-iasd.png" alt="Logo da Igreja Adventista do Sétimo Dia"><span class="brand-copy"><strong>IASD</strong><small>SETOR SUL</small></span></a><div class="topbar-note"><span class="live-dot"></span> PROGRAMAÇÃO DO CULTO</div></header>
    <nav class="view-tabs" aria-label="Visões da programação"><button type="button" [class.active]="!showMonthView" (click)="showMonthView = false">Roteiro do culto</button><button type="button" [class.active]="showMonthView" (click)="openMonthView()">Escala mensal</button></nav>
    @if (showMonthView) {
      <section class="month-view"><div class="month-heading"><div><p class="eyebrow">PROGRAMAÇÃO DA IGREJA</p><h1>{{ monthTitle }}</h1></div><div class="month-controls"><button type="button" class="date-step" (click)="shiftMonth(-1)" aria-label="Mês anterior">‹</button><button type="button" class="date-step" (click)="shiftMonth(1)" aria-label="Próximo mês">›</button></div></div>
        @if (monthLoading) { <div class="schedule-state">Carregando cultos do mês…</div> }
        @else {
          <div class="month-calendar"><div class="weekday-head">@for (weekday of weekdays; track weekday) { <span>{{ weekday }}</span> }</div><div class="month-grid">@for (cell of calendarCells; track cell.date) { <article class="calendar-cell" [class.outside-month]="!cell.inMonth"><span class="calendar-day">{{ cell.day }}</span>@for (event of cell.events; track event.id) { <button type="button" class="calendar-event" (click)="openCalendarEvent(event)"><strong>{{ event.time || event.title }}</strong>@if (event.time) { <span>{{ event.title }}</span> }<small class="calendar-description">{{ event.description }}</small>@if (event.ancientName) { <small>Ancião: {{ event.ancientName }}</small> }@if (event.preacherName) { <small>Pregador: {{ event.preacherName }}</small> }</button> }</article> }</div></div>
          @if (!hasMonthEvents) { <p class="month-empty">Nenhum culto encontrado neste mês.</p> }
        }
      </section>
    } @else {
    <!-- <section class="intro" id="inicio"><div class="intro-copy"><p class="eyebrow">UM TEMPO DE FÉ, COMUNIDADE E ESPERANÇA</p><h1>{{ greeting }}<span>.</span></h1><p class="intro-sub">Que bom ter você aqui. Este é o nosso momento de adoração.</p></div><div class="date-card"><span class="date-day">{{ day }}</span><span class="date-month">{{ monthYear }}</span><span class="date-rule"></span><span class="date-label">CULTO DE {{ selected.label.toUpperCase() }}</span></div></section> -->
    <section class="date-selector" aria-label="Escolher data do culto"><button type="button" class="date-step" (click)="shiftDate(-1)" aria-label="Dia anterior">‹</button><label>DATA DO CULTO<input type="date" [value]="selectedDate" (change)="changeDate($any($event.target).value)"></label><button type="button" class="date-step" (click)="shiftDate(1)" aria-label="Próximo dia">›</button>
    <!-- <button type="button" class="today-button" (click)="goToday()">Hoje</button> -->
    @if (hasService) { <div class="export-control"><button type="button" class="share-image-button" aria-label="Opcoes de exportacao" aria-haspopup="menu" [attr.aria-expanded]="exportMenuOpen" (click)="exportMenuOpen = !exportMenuOpen"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.5-4.5M8.2 13.2l7.5 4.5"/></svg><span>Exportar</span></button>@if (exportMenuOpen) { <div class="export-menu" role="menu"><button type="button" role="menuitem" (click)="share()">Imagem PNG</button><button type="button" role="menuitem" (click)="shareText()">Texto TXT</button></div> }</div> }</section>
    @if (shareMessage) { <p class="share-message" role="status">{{ shareMessage }}</p> }
    @if (loadingSchedule) { <section class="schedule-state">Buscando a programação desta data…</section> }
    @else if (!hasService) { <section class="schedule-state"><span class="state-flower">✳</span><p class="eyebrow">SEM PROGRAMAÇÃO</p><h2>Nenhum culto cadastrado</h2><p>Não encontramos um evento de culto para esta data na Google Agenda.</p></section> }
    @else {
      <section class="service-card" aria-label="Informações do culto"><div class="service-main"><div class="service-kicker"><span class="sun-icon">✳</span>{{ selected.label.toUpperCase() }}</div><h2>{{ selected.title }}</h2><p>{{ serviceDescription || 'Um tempo de comunhão, louvor e esperança.' }}</p></div><div class="service-meta"><div class="meta-item"><span class="meta-icon">⌖</span><div><small>ONDE</small><strong>IASD Setor Sul</strong></div></div><div class="meta-item"><span class="meta-icon">◷</span><div><small>HORÁRIO</small><strong>{{ selected.time }}</strong></div></div>@if (ancientName) { <div class="meta-item"><span class="meta-icon elder-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="3.25"/><path d="M5.5 20a6.5 6.5 0 0 1 13 0"/></svg></span><div><small>ANCIÃO RESPONSÁVEL</small><strong>{{ ancientName }}</strong></div></div> }@if (preacherName) { <div class="meta-item"><span class="meta-icon elder-icon">☼</span><div><small>PREGAÇÃO</small><strong>{{ preacherName }}</strong></div></div> }<div class="service-flower" aria-hidden="true">✳</div></div></section>
      <section class="program" aria-labelledby="program-title"><div class="section-heading"><div><p class="eyebrow">EM COMUNIDADE</p><h2>Nosso roteiro</h2></div><span class="duration">{{ selected.duration }}</span></div><div class="timeline">@for (item of selected.items; track $index; let last = $last) { <article class="program-row" [class.feature-row]="item.kind === 'feature'" [class.last-row]="last"><span class="timeline-time">{{ item.time ?? '•' }}</span><span class="timeline-track"><span class="timeline-dot" [class.feature-dot]="item.kind === 'feature'"></span><span class="timeline-line"></span></span><div class="program-content"><span class="program-icon" aria-hidden="true">@if (isMinimalPlusIcon(item.icon)) { <svg viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></svg> } @else if (isMinimalPlayIcon(item.icon)) { <svg viewBox="0 0 24 24"><path d="m9 6 7 6-7 6z"/></svg> } @else { {{ item.icon }} }</span><div class="program-text"><h3>{{ item.title }}</h3>@if (item.detail) { <p>{{ item.detail }}</p> }</div>@if (item.kind === 'feature') { <span class="feature-label">DESTAQUE</span> }</div></article> }</div></section>
    }
    @if (programRepository.isConfigured() && hasService) {
      <section class="editor-access"><button type="button" class="editor-toggle" (click)="editorOpen = !editorOpen">{{ editorOpen ? 'Fechar edição' : 'Editar roteiro' }}</button>
        @if (editorOpen) {
          <div class="editor-panel"><p class="eyebrow">EDIÇÃO AUTORIZADA</p>
            @if (!signedIn) {
              @if (!emailCodeSent) {
                <p class="editor-help">Informe o e-mail autorizado. Enviaremos um codigo para confirmar o acesso neste app.</p>
                <label>E-mail<input type="email" autocomplete="email" placeholder="voce@exemplo.com" [value]="email" (input)="email = $any($event.target).value"></label>
                <button type="button" class="editor-action" (click)="sendEmailCode()">Enviar codigo de acesso</button>
              } @else {
                <p class="editor-help">Enviamos um codigo para {{ email }}. Digite-o aqui para entrar neste app.</p>
                <label>Codigo do e-mail<input type="text" inputmode="numeric" autocomplete="one-time-code" [value]="emailCode" (input)="emailCode = $any($event.target).value"></label>
                <div class="editor-buttons"><button type="button" class="editor-action" (click)="verifyEmailCode()">Confirmar codigo</button><button type="button" class="editor-quiet" (click)="sendEmailCode()">Reenviar</button><button type="button" class="editor-quiet" (click)="emailCodeSent = false">Trocar e-mail</button></div>
              }
            } @else {
              <p class="editor-help">Edite os itens do culto de {{ selected.label }}. Salvar cria ou atualiza o roteiro de hoje.</p>
              <label>Ancião responsável<input type="text" autocomplete="name" placeholder="Nome do ancião" [value]="ancientName" (input)="ancientName = $any($event.target).value"></label>
              <label>Descrição do culto<input type="text" placeholder="Ex.: Culto de gratidão" [value]="serviceDescription" (input)="serviceDescription = $any($event.target).value"></label>
              <label>Pregador<input type="text" autocomplete="name" placeholder="Nome do pregador" [value]="preacherName" (input)="preacherName = $any($event.target).value"></label>
              <div class="editable-items">@for (item of draftItems; track $index; let i = $index) {
                <article class="editable-item"><div class="editable-item-heading"><strong>ITEM {{ i + 1 }}</strong><div><button type="button" class="editor-quiet small-action" [disabled]="i === 0" (click)="moveItem(i, -1)" aria-label="Mover para cima">↑</button><button type="button" class="editor-quiet small-action" [disabled]="i === draftItems.length - 1" (click)="moveItem(i, 1)" aria-label="Mover para baixo">↓</button><button type="button" class="editor-quiet small-action remove-action" (click)="removeItem(i)" aria-label="Remover item">Remover</button></div></div>
                  <div class="edit-fields"><label>Horário<input [value]="item.time ?? ''" placeholder="Ex.: 09:00" (input)="updateItem(i, 'time', $any($event.target).value)"></label><label>Atividade<input [value]="item.title" (input)="updateItem(i, 'title', $any($event.target).value)"></label></div>
                  <label>Detalhes<textarea rows="2" [value]="item.detail ?? ''" (input)="updateItem(i, 'detail', $any($event.target).value)"></textarea></label>
                </article>
              }</div>
              <button type="button" class="editor-quiet add-item" (click)="addItem()">+ Adicionar item</button>
              <div class="editor-buttons"><button type="button" class="editor-action" (click)="saveDraft()">Salvar roteiro de hoje</button><button type="button" class="editor-quiet" (click)="signOut()">Sair</button></div>
            }
            @if (editorMessage) { <p class="editor-message" role="status">{{ editorMessage }}</p> }
          </div>
        }
      </section>
    }
    <footer class="footer"><div class="footer-mark">✳</div><p>“Alegrei-me quando me disseram:<br>Vamos à casa do Senhor.” <span>Salmos 122:1</span></p><span class="footer-signature">COM CARINHO, IASD SETOR SUL</span></footer>
    }
  </main>
` })
export class AppComponent {
  readonly programRepository = programRepository;
  selectedDate = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
  hasService = false;
  loadingSchedule = true;
  ancientName = '';
  preacherName = '';
  serviceDescription = '';
  private calendarEventId: string | null = null;
  showMonthView = false;
  monthLoading = false;
  calendarCells: CalendarCell[] = [];
  readonly weekdays = ['DOM', 'SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB'];
  selectedMonth = this.selectedDate.slice(0, 7);
  plans: ServicePlan[] = [
    { id: 'saturday', label: 'Sábado', title: 'Sábado de adoração', time: '08h50 – 11h55', duration: 'MANHÃ · 08H50 – 11H55', items: saturdayPlan },
    { id: 'sunday', label: 'Domingo', title: 'Culto de domingo', time: '18h45 – 20h00', duration: 'NOITE · 18H45 – 20H00', items: [
      { time: '18:45', title: 'Momentos de louvor', detail: 'Hino 11 — Maior que tudo\nHino 64 — Vaso Novo\nHino 403 — Renova-me', icon: '♫' },
      { time: '18:55', title: 'Hino inicial', detail: '240 — Brilhar por Ti', icon: '♫' },
      { time: '19:06', title: 'Oração de joelhos', icon: '♡' },
      { time: '19:10', title: 'Mensagem musical', detail: 'Núbia', icon: '♫' },
      { time: '19:15', title: 'Pregação', detail: 'Ronaldo', icon: '☼', kind: 'feature' },
      { time: '19:55', title: 'Mensagem musical', detail: 'Núbia', icon: '♫' },
      { time: '20:00', title: 'Oração final', icon: '♡' }
    ] },
    { id: 'wednesday', label: 'Quarta', title: 'Culto de quarta-feira', time: '19h45 – 21h00', duration: 'NOITE · 19H45 – 21H00', items: [
      { time: '19:45', title: 'Momentos de louvor', detail: 'Hino 11 — Maior que tudo\nHino 64 — Vaso Novo\nHino 403 — Renova-me', icon: '♫' },
      { time: '20:05', title: 'Hino inicial', detail: '240 — Brilhar por Ti', icon: '♫' },
      { time: '20:10', title: 'Oração de invocação', icon: '♡' },
      { time: '20:12', title: 'Pedidos de oração da igreja', icon: '♡' },
      { time: '20:25', title: 'Oração intercessora de joelhos', icon: '♡' },
      { time: '20:30', title: 'Pregação', detail: 'Ronaldo', icon: '☼', kind: 'feature' },
      { time: '21:00', title: 'Oração final', icon: '♡' }
    ] }
  ];
  selected = this.plans[0];
  editorOpen = false;
  signedIn = false;
  email = '';
  emailCode = '';
  emailCodeSent = false;
  draftItems: ProgramItem[] = this.selected.items.map(item => ({ ...item }));
  editorMessage = '';
  shareMessage = '';
  exportMenuOpen = false;
  constructor(private readonly changeDetector: ChangeDetectorRef) {
    if (programRepository.isConfigured()) void this.checkSession();
    if (programRepository.isConfigured() || googleCalendarRepository.isConfigured()) void this.loadFromSupabase();
  }
  get day(): string { return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', timeZone: 'America/Sao_Paulo' }).format(new Date(`${this.selectedDate}T12:00:00-03:00`)); }
  get monthYear(): string { return new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric', timeZone: 'America/Sao_Paulo' }).format(new Date(`${this.selectedDate}T12:00:00-03:00`)).toUpperCase(); }
  get monthTitle(): string { const [year, month] = this.selectedMonth.split('-').map(Number); const value = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date(year, month - 1, 15)); return value.charAt(0).toLocaleUpperCase('pt-BR') + value.slice(1); }
  get hasMonthEvents(): boolean { return this.calendarCells.some(cell => cell.events.length > 0); }
  get greeting(): string { return `Bom ${this.selected.id === 'saturday' ? 'sábado' : this.selected.id === 'sunday' ? 'domingo' : 'dia'}`; }
  changeDate(value: string): void { if (!value) return; this.selectedDate = value; this.loadingSchedule = true; this.hasService = false; void this.loadSelectedDate(); }
  shiftDate(offset: number): void { const nextDate = new Date(`${this.selectedDate}T12:00:00-03:00`); nextDate.setDate(nextDate.getDate() + offset); this.changeDate(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(nextDate)); }
  goToday(): void { this.changeDate(new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date())); }
  async openMonthView(): Promise<void> { this.selectedMonth = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date()).slice(0, 7); this.showMonthView = true; await this.loadMonth(); }
  async shiftMonth(offset: number): Promise<void> { const [year, month] = this.selectedMonth.split('-').map(Number); const date = new Date(year, month - 1 + offset, 15); this.selectedMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`; await this.loadMonth(); }
  openCalendarEvent(event: AgendaBlock): void { this.showMonthView = false; this.changeDate(event.date); }
  private async loadMonth(): Promise<void> {
    this.monthLoading = true; this.changeDetector.markForCheck();
    try {
      const [year, month] = this.selectedMonth.split('-').map(Number);
      const lastDay = new Date(year, month, 0).getDate();
      const startDate = `${this.selectedMonth}-01`;
      const endDate = `${this.selectedMonth}-${String(lastDay).padStart(2, '0')}`;
      const [events, services] = await Promise.all([
        googleCalendarRepository.listMonth(this.selectedMonth),
        programRepository.isConfigured() ? programRepository.listServices(startDate, endDate) : Promise.resolve([])
      ]);
      const serviceByDate = new Map(services.map(service => [service.service_date, service]));
      const blocks = new Map<string, AgendaBlock[]>();
      for (const event of events) {
        const date = this.eventDate(event.start);
        const service = serviceByDate.get(date);
        const block: AgendaBlock = { id: event.id, date, title: event.summary, description: service?.description || event.description || event.summary, time: this.eventTime(event.start, event.end), ancientName: service?.ancient_name ?? '', preacherName: service?.preacher_name ?? '' };
        blocks.set(date, [...(blocks.get(date) ?? []), block]);
      }
      const first = new Date(year, month - 1, 1, 12);
      const offset = first.getDay();
      const gridStart = new Date(year, month - 1, 1 - offset, 12);
      this.calendarCells = Array.from({ length: 42 }, (_, index) => {
        const date = new Date(gridStart); date.setDate(gridStart.getDate() + index);
        const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        return { date: key, day: date.getDate(), inMonth: date.getMonth() === month - 1, events: blocks.get(key) ?? [] };
      });
    } catch (error) {
      this.editorMessage = error instanceof Error ? error.message : 'Não foi possível carregar a escala mensal.';
      this.calendarCells = [];
    }
    this.monthLoading = false; this.changeDetector.markForCheck();
  }
  selectPlan(plan: ServicePlan): void { this.selected = plan; this.draftItems = plan.items.map(item => ({ ...item })); this.editorMessage = ''; }
  updateItem(index: number, field: 'time' | 'title' | 'detail', value: string): void {
    this.draftItems = this.draftItems.map((item, i) => i === index ? { ...item, [field]: value } : item);
  }
  addItem(): void { this.draftItems = [...this.draftItems, { time: '', title: 'Novo item', detail: '', icon: 'plus' }]; }
  removeItem(index: number): void { this.draftItems = this.draftItems.filter((_, i) => i !== index); }
  moveItem(index: number, offset: number): void {
    const target = index + offset;
    if (target < 0 || target >= this.draftItems.length) return;
    const next = [...this.draftItems];
    [next[index], next[target]] = [next[target], next[index]];
    this.draftItems = next;
  }
  private async loadFromSupabase(): Promise<void> {
    try {
      if (programRepository.isConfigured()) {
        const templates = await programRepository.listTemplates();
        if (templates.length) this.plans = templates.map(template => ({ id: template.type, label: template.label, title: template.title, time: template.time, duration: template.time, items: template.items }));
      }
      if (googleCalendarRepository.isConfigured()) {
        const nextEvent = await googleCalendarRepository.getNextEvent();
        if (nextEvent) this.selectedDate = this.eventDate(nextEvent.start);
      }
      await this.loadSelectedDate();
    } catch (error) {
      console.error('Não foi possível carregar a programação do Supabase.', error);
      this.editorMessage = 'Não foi possível carregar o Supabase. Exibindo os roteiros padrão locais.';
      this.changeDetector.markForCheck();
    }
  }
  private async loadSelectedDate(): Promise<void> {
    try {
      const [event, service] = await Promise.all([
        googleCalendarRepository.getEvent(this.selectedDate),
        programRepository.isConfigured() ? programRepository.getService(this.selectedDate) : Promise.resolve(null)
      ]);
      if (!event) {
        this.hasService = false;
        this.ancientName = '';
        this.preacherName = '';
        this.serviceDescription = '';
        this.calendarEventId = null;
        this.selected = { ...this.plans[0], title: 'Nenhum culto cadastrado', items: [] };
        this.draftItems = [];
        this.editorMessage = '';
        this.loadingSchedule = false;
        this.changeDetector.markForCheck();
        return;
      }
      this.hasService = true;
      this.calendarEventId = event.id;
      const type = event.type;
      let plan = this.plans.find(candidate => candidate.id === type) ?? this.plans[0];
      if (event?.type === 'other' && !this.plans.some(candidate => candidate.id === 'other')) {
        plan = { id: 'other', label: 'Especial', title: event.summary, time: this.eventTime(event.start, event.end), duration: 'PROGRAMAÇÃO ESPECIAL', items: [] };
      }
      this.selected = service && type === plan.id
        ? { ...plan, title: service.title, items: service.items }
        : event ? { ...plan, title: event.summary, time: this.eventTime(event.start, event.end) || plan.time } : plan;
      this.ancientName = service?.ancient_name ?? '';
      this.preacherName = service?.preacher_name ?? '';
      this.serviceDescription = service?.description ?? event.description ?? '';
      this.draftItems = this.selected.items.map(item => ({ ...item }));
      this.editorMessage = '';
    } catch (error) {
      this.hasService = false;
      this.editorMessage = error instanceof Error ? error.message : 'Não foi possível carregar esta data.';
    }
    this.loadingSchedule = false;
    this.changeDetector.markForCheck();
  }
  private eventDate(value: string): string { return value.includes('T') ? new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date(value)) : value; }
  private eventTime(start: string, end: string): string {
    if (!start.includes('T')) return '';
    const options: Intl.DateTimeFormatOptions = { hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' };
    const from = new Intl.DateTimeFormat('pt-BR', options).format(new Date(start));
    const to = end.includes('T') ? ` – ${new Intl.DateTimeFormat('pt-BR', options).format(new Date(end))}` : '';
    return `${from}${to}`;
  }
  private async checkSession(): Promise<void> {
    const { supabase } = await import('./supabase-client');
    if (!supabase) return;
    supabase.auth.onAuthStateChange((_event, session) => {
      this.signedIn = !!session;
      this.changeDetector.markForCheck();
    });
    const { data } = await supabase.auth.getSession();
    this.signedIn = !!data.session;
    this.changeDetector.markForCheck();
  }
  async sendEmailCode(): Promise<void> {
    try {
      await programRepository.signInWithEmail(this.email);
      this.emailCodeSent = true;
      this.emailCode = '';
      this.editorMessage = '';
    } catch (error) {
      this.editorMessage = error instanceof Error ? error.message : 'Nao foi possivel enviar o codigo.';
    }
    this.changeDetector.markForCheck();
  }
  async verifyEmailCode(): Promise<void> {
    try {
      await programRepository.verifyEmailCode(this.email, this.emailCode);
      this.emailCode = '';
      this.editorMessage = 'Acesso confirmado neste app.';
    } catch (error) {
      this.editorMessage = error instanceof Error ? error.message : 'Codigo invalido ou expirado.';
    }
    this.changeDetector.markForCheck();
  }
  async saveDraft(): Promise<void> {
    try {
      const items = this.draftItems.map(item => ({ ...item, time: item.time?.trim() || undefined, detail: item.detail?.trim() || undefined }));
      if (items.some(item => !item.title.trim())) throw new Error('Preencha a atividade de cada item do roteiro.');
      await programRepository.saveService({ service_date: this.selectedDate, service_type: this.serviceTypeFor(this.selected.id), title: this.selected.title, description: this.serviceDescription.trim() || null, ancient_name: this.ancientName.trim() || null, preacher_name: this.preacherName.trim() || null, items, google_event_id: this.calendarEventId });
      this.selected = { ...this.selected, items };
      this.editorMessage = 'Roteiro salvo no Supabase.';
      if (this.calendarEventId && this.ancientName.trim()) {
        const { supabase } = await import('./supabase-client');
        const { error } = await supabase!.functions.invoke('sync-calendar-elder', { body: { service_date: this.selectedDate } });
        if (error) this.editorMessage = 'Roteiro e ancião salvos no Supabase. A cópia na descrição do Google Agenda não foi atualizada.';
      }
      if (this.showMonthView) await this.loadMonth();
    } catch (error) { this.editorMessage = error instanceof Error ? error.message : 'Não foi possível salvar o roteiro.'; }
    this.changeDetector.markForCheck();
  }
  private serviceTypeFor(id: string): 'saturday' | 'sunday' | 'wednesday' | 'other' {
    const normalized = id.toLocaleLowerCase('pt-BR');
    if (normalized === 'saturday' || normalized.includes('sabad')) return 'saturday';
    if (normalized === 'sunday' || normalized.includes('domingo')) return 'sunday';
    if (normalized === 'wednesday' || normalized.includes('quarta')) return 'wednesday';
    return 'other';
  }
  async signOut(): Promise<void> { await programRepository.signOut(); this.signedIn = false; this.editorMessage = 'Sessão encerrada.'; this.changeDetector.markForCheck(); }
  async shareText(): Promise<void> {
    this.exportMenuOpen = false;
    try {
      const formattedDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full', timeZone: 'America/Sao_Paulo' }).format(new Date(`${this.selectedDate}T12:00:00-03:00`));
      const lines = ['Agenda IASD', this.selected.title, formattedDate, ''];
      if (this.serviceDescription.trim()) lines.push(this.serviceDescription.trim());
      lines.push('Local: IASD Setor Sul', `Hor\u00e1rio: ${this.selected.time}`);
      if (this.ancientName.trim()) lines.push(`Anci\u00e3o respons\u00e1vel: ${this.ancientName.trim()}`);
      if (this.preacherName.trim()) lines.push(`Pregador: ${this.preacherName.trim()}`);
      lines.push('', 'ROTEIRO');
      for (const item of this.selected.items) {
        lines.push(`${item.time ? `${item.time} ` : ''}${item.title}`);
        if (item.detail?.trim()) lines.push(item.detail.trim());
        lines.push('');
      }
      const file = new File([lines.join('\n')], `roteiro-${this.selectedDate}.txt`, { type: 'text/plain;charset=utf-8' });
      const shareData: ShareData = { title: `Roteiro de ${this.selected.label}`, files: [file] };
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share(shareData);
        this.shareMessage = '';
      } else {
        const url = URL.createObjectURL(file);
        const link = document.createElement('a');
        link.href = url;
        link.download = file.name;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 1000);
        this.shareMessage = 'Arquivo TXT baixado.';
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      this.shareMessage = error instanceof Error ? error.message : 'Nao foi possivel exportar o TXT.';
    }
    this.changeDetector.markForCheck();
  }
  async share(): Promise<void> {
    this.exportMenuOpen = false;
    try {
      const paddingLeft = 52;
      const paddingRight = 34;
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      if (!context) throw new Error('Este navegador nao conseguiu criar a imagem.');
      context.font = 'bold 19px Arial';
      const maxTimeWidth = Math.max(0, ...this.selected.items.map(item => context.measureText(item.time || '\u2022').width));
      const timelineColumnWidth = Math.max(132, 28 + maxTimeWidth + 32);
      const formattedDate = new Intl.DateTimeFormat('pt-BR', { dateStyle: 'full', timeZone: 'America/Sao_Paulo' }).format(new Date(`${this.selectedDate}T12:00:00-03:00`));
      const info = [this.serviceDescription, 'Local: IASD Setor Sul', `Hor\u00e1rio: ${this.selected.time}`, this.ancientName ? `Anci\u00e3o respons\u00e1vel: ${this.ancientName}` : '', this.preacherName ? `Pregador: ${this.preacherName}` : ''].filter(Boolean);
      let widestText = 0;
      const measure = (text: string, font: string, indent = 0): void => {
        context.font = font;
        widestText = Math.max(widestText, context.measureText(text).width + indent);
      };
      measure(this.selected.title, 'bold 60px Georgia');
      measure(formattedDate, '24px Arial');
      measure('IASD  SETOR SUL', 'bold 20px Arial');
      measure('PROGRAMA\u00c7\u00c3O DO CULTO', 'bold 17px Arial');
      measure('DETALHES DO CULTO', 'bold 15px Arial');
      measure('Roteiro', 'bold 32px Georgia');
      measure('\u201cAlegrei-me quando me disseram: Vamos \u00e0 casa do Senhor.\u201d', 'italic 18px Georgia');
      for (const line of info) measure(line, '24px Arial');
      for (const item of this.selected.items) {
        measure(item.time || '\u2022', 'bold 19px Arial', 28);
        measure(item.title, 'bold 25px Arial', timelineColumnWidth);
        for (const detail of (item.detail ?? '').split('\n')) measure(detail, '21px Arial', timelineColumnWidth);
      }
      const width = Math.max(720, Math.min(1080, Math.ceil(widestText + paddingLeft + paddingRight + 8)));
      const contentWidth = width - paddingLeft - paddingRight;
      const textColumnWidth = width - paddingRight - paddingLeft - timelineColumnWidth;
      const detailRows = this.selected.items.map(item => {
        context.font = 'bold 25px Arial';
        const titleLines = this.wrapText(context, item.title, textColumnWidth);
        context.font = '21px Arial';
        const details = item.detail?.split('\n').flatMap(line => this.wrapText(context, line, textColumnWidth)) ?? [];
        return { item, titleLines, details };
      });
      context.font = '24px Arial';
      const infoLines = info.flatMap(line => this.wrapText(context, line, contentWidth));
      const rowHeight = detailRows.map(row => Math.max(84, 36 + row.titleLines.length * 33 + row.details.length * 30));
      const height = 624 + infoLines.length * 34 + rowHeight.reduce((sum, value) => sum + value, 0);
      canvas.width = width;
      canvas.height = height;
      context.fillStyle = '#f4f3ef';
      context.fillRect(0, 0, width, height);
      context.fillStyle = '#173e35';
      context.fillRect(0, 0, width, 365);
      context.fillStyle = '#cfb77f'; context.font = 'bold 20px Arial'; context.letterSpacing = '4px'; context.fillText('IASD  SETOR SUL', paddingLeft, 67);
      context.fillStyle = '#d4d8ce'; context.font = 'bold 17px Arial'; context.fillText('PROGRAMA\u00c7\u00c3O DO CULTO', paddingLeft, 126);
      context.fillStyle = '#f8f6ee'; context.font = 'bold 60px Georgia';
      const titleLines = this.wrapText(context, this.selected.title, contentWidth);
      titleLines.slice(0, 2).forEach((line, index) => context.fillText(line, paddingLeft, 204 + index * 70));
      context.fillStyle = '#e0d3b0'; context.font = '24px Arial'; context.fillText(formattedDate, paddingLeft, 324);

      let y = 420;
      context.fillStyle = '#8a8e83'; context.font = 'bold 15px Arial'; context.letterSpacing = '2px'; context.fillText('DETALHES DO CULTO', paddingLeft, y);
      y += 39;
      context.letterSpacing = '0px';
      context.fillStyle = '#34433a'; context.font = '24px Arial';
      for (const line of infoLines) { context.fillText(line, paddingLeft, y); y += 34; }
      y += 20; context.strokeStyle = '#d5d6ce'; context.beginPath(); context.moveTo(paddingLeft, y); context.lineTo(width - paddingRight, y); context.stroke();
      y += 43; context.fillStyle = '#173e35'; context.font = 'bold 32px Georgia'; context.fillText('Roteiro', paddingLeft, y); y += 32;
      detailRows.forEach((row, index) => {
        const top = y; context.fillStyle = '#b29a66'; context.beginPath(); context.arc(paddingLeft + 7, top + 5, 7, 0, Math.PI * 2); context.fill();
        context.fillStyle = '#848a80'; context.font = 'bold 19px Arial'; context.fillText(row.item.time || '\u2022', paddingLeft + 28, top + 11);
        context.fillStyle = '#26332d'; context.font = 'bold 25px Arial';
        row.titleLines.forEach((line, lineIndex) => context.fillText(line, paddingLeft + timelineColumnWidth, top + 11 + lineIndex * 33));
        let detailY = top + 17 + row.titleLines.length * 33;
        context.fillStyle = '#72786f'; context.font = '21px Arial';
        for (const line of row.details) { context.fillText(line, paddingLeft + timelineColumnWidth, detailY); detailY += 30; }
        y += rowHeight[index]; context.strokeStyle = '#deded7'; context.beginPath(); context.moveTo(paddingLeft + 28, y - 20); context.lineTo(width - paddingRight, y - 20); context.stroke();
      });
      context.fillStyle = '#8b8e84'; context.font = 'italic 18px Georgia'; context.fillText('\u201cAlegrei-me quando me disseram: Vamos \u00e0 casa do Senhor.\u201d', paddingLeft, height - 42);
      const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(result => result ? resolve(result) : reject(new Error('Nao foi possivel gerar a imagem.')), 'image/png'));
      const file = new File([blob], `roteiro-${this.selectedDate}.png`, { type: 'image/png' });
      const shareData: ShareData = { title: `Roteiro de ${this.selected.label}`, files: [file] };
      if (navigator.share && navigator.canShare?.({ files: [file] })) {
        await navigator.share(shareData);
        this.shareMessage = '';
      } else {
        const url = URL.createObjectURL(blob); const link = document.createElement('a'); link.href = url; link.download = file.name; link.click(); URL.revokeObjectURL(url);
        this.shareMessage = 'Imagem baixada. Agora voce pode anexa-la a mensagem.';
      }
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return;
      this.shareMessage = error instanceof Error ? error.message : 'Nao foi possivel compartilhar a imagem.';
    }
    this.changeDetector.markForCheck();
  }
  isMinimalPlusIcon(icon: string): boolean { return icon === 'plus' || icon === '\u2733'; }
  isMinimalPlayIcon(icon: string): boolean { return icon === 'play' || icon === '\u25b6'; }
  private wrapText(context: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
    const words = text.split(/\s+/); const lines: string[] = []; let line = '';
    for (const word of words) { const candidate = line ? `${line} ${word}` : word; if (line && context.measureText(candidate).width > maxWidth) { lines.push(line); line = word; } else line = candidate; }
    if (line) lines.push(line);
    return lines;
  }
}
