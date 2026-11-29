import {
  BadgeCheck,
  Ban,
  Clock3,
  Send,
  UsersRound,
} from "lucide-react";
import type { PersistedLead } from "../../features/leads/remote-leads";
import { ProspectingInsights } from "../../features/analytics/ProspectingInsights";
import type { NextActionType } from "../../features/next-actions/types";
import { DailyProspectingQueue } from "../../features/next-actions/DailyProspectingQueue";
import type { AppView } from "../app-shell/AppShell";
import { MetricCard } from "../app-shell/MetricCard";
import { AnimatedNumber } from "../app-shell/AnimatedNumber";
import { PageHeader } from "../app-shell/PageHeader";
import { IdealCustomerPanel } from "../../features/qualification/IdealCustomerPanel";

type Counts = {
  all: number;
  send_message: number;
  waiting: number;
  accepted: number;
  rejected: number;
};

function formatRelativeDate(value: string) {
  const timestamp = new Date(value).getTime();
  if (!Number.isFinite(timestamp)) return "Data indisponível";
  const diff = Date.now() - timestamp;
  if (diff < 60_000) return "agora";
  if (diff < 3_600_000) return `há ${Math.max(1, Math.floor(diff / 60_000))} min`;
  if (diff < 86_400_000) return `há ${Math.max(1, Math.floor(diff / 3_600_000))}h`;
  const days = Math.max(1, Math.floor(diff / 86_400_000));
  if (days === 1) return "ontem";
  if (days < 30) return `há ${days} dias`;
  return new Intl.DateTimeFormat("pt-BR").format(new Date(timestamp));
}

export function DashboardView({
  counts,
  leads,
  remoteReady,
  remoteError,
  onOpenLead,
  onNavigate,
  onShowTodayActions,
  onScheduleAction,
  onCompleteAction,
}: {
  counts: Counts;
  leads: PersistedLead[];
  remoteReady: boolean;
  remoteError: string;
  onOpenLead: (lead: PersistedLead) => void;
  onNavigate: (view: AppView) => void;
  onShowTodayActions: () => void;
  onScheduleAction: (id: string, type: NextActionType, date: string) => void;
  onCompleteAction: (id: string) => void;
}) {
  const workedContacts = counts.waiting + counts.accepted + counts.rejected;
  const conversion =
    workedContacts > 0 ? Math.round((counts.accepted / workedContacts) * 100) : null;
  const recentLeads = [...leads]
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .slice(0, 7);
  return (
    <section className="dashboard-view saas-page">
      <PageHeader
        eyebrow="CENTRAL DE OPERAÇÕES"
        title="Dashboard"
        description="Acompanhe seus leads, próximos contatos e resultados de prospecção."
        actions={
          <div className={remoteReady ? "saas-sync-pill active" : "saas-sync-pill"}>
            <BadgeCheck size={13} aria-hidden="true" />
            <span>{remoteReady ? "CRM conectado" : "Conectando CRM"}</span>
            <small>Dados da carteira</small>
          </div>
        }
      />

      {remoteError && <p className="saas-inline-notice">{remoteError}</p>}

      <div className="dashboard-metrics">
        <MetricCard label="Total de leads" value={counts.all} tone="primary" icon={<UsersRound size={17} />} />
        <MetricCard label="Enviar mensagem" value={counts.send_message} icon={<Send size={17} />} />
        <MetricCard label="Aguardando" value={counts.waiting} tone="waiting" icon={<Clock3 size={17} />} />
        <MetricCard label="Aceitos" value={counts.accepted} tone="accepted" icon={<BadgeCheck size={17} />} />
        <MetricCard label="Recusados" value={counts.rejected} tone="rejected" icon={<Ban size={17} />} />
      </div>

      <div className="dashboard-priority-grid">
        <IdealCustomerPanel leads={leads} onOpenLead={onOpenLead} />
        <DailyProspectingQueue leads={leads} onOpenLead={onOpenLead} onShowAll={onShowTodayActions} onSchedule={onScheduleAction} onComplete={onCompleteAction}/>
      </div>

      <div className="dashboard-secondary-grid">
        <section className="dashboard-panel dashboard-performance">
          <div className="dashboard-panel-heading">
            <div>
              <span>PERFORMANCE COMERCIAL</span>
              <strong>Conversão dos contatos trabalhados</strong>
            </div>
          </div>
          <div className="dashboard-conversion">
            <strong>{conversion === null ? "—" : <><AnimatedNumber value={conversion} />%</>}</strong>
            <p>
              {workedContacts > 0
                ? `${counts.accepted} aceitos em ${workedContacts} contatos que já saíram de “Enviar mensagem”.`
                : "A taxa aparece quando houver contatos em andamento, aceitos ou recusados."}
            </p>
          </div>
          <small className="dashboard-formula">
            Fórmula: aceitos ÷ (aguardando + aceitos + recusados).
          </small>
        </section>

        <ProspectingInsights leads={leads} onViewLeads={() => onNavigate("leads")} />

      </div>

      <div className="dashboard-columns">
        <section className="dashboard-panel dashboard-updates">
          <div className="dashboard-panel-heading">
            <div>
              <span>CARTEIRA COMERCIAL</span>
              <strong>Leads cadastrados recentemente</strong>
            </div>
          </div>

          {recentLeads.length === 0 ? (
            <p className="dashboard-panel-empty">
              Nenhum lead cadastrado ainda. Use Buscar Leads para começar sua carteira.
            </p>
          ) : (
            <div className="dashboard-feed">
              {recentLeads.map((lead) => (
                <button
                  type="button"
                  key={lead.id}
                  onClick={() => onOpenLead(lead)}
                >
                  <span className="dashboard-feed-dot" />
                  <span>
                    <strong>{lead.company}</strong>
                    <small>
                      {lead.segment} · {formatRelativeDate(lead.createdAt)}
                    </small>
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

      </div>
    </section>
  );
}
