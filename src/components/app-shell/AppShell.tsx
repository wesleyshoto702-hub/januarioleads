import {
  BarChart3,
  Bell,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Search,
  Settings,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { WorkspaceGuide } from "./WorkspaceGuide";
import { WorkspaceAmbientParticles } from "./WorkspaceAmbientParticles";
import { WorkspaceMotionContext } from "./WorkspaceMotionContext";
import type { AccentColor } from "../../features/settings/user-settings";

export type AppView =
  | "dashboard"
  | "leads"
  | "search"
  | "prospecting"
  | "messages"
  | "settings";

const NAV_ITEMS: Array<{
  view: AppView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { view: "dashboard", label: "Dashboard", icon: LayoutDashboard },
  { view: "leads", label: "Meus Leads", icon: Users },
  { view: "search", label: "Buscar Leads", icon: Search },
  { view: "prospecting", label: "Informações de Prospecção", icon: BarChart3 },
  { view: "messages", label: "Mensagens", icon: MessageCircle },
];

const VIEW_TITLES: Record<AppView, string> = {
  dashboard: "Dashboard",
  leads: "Meus Leads",
  search: "Buscar Leads",
  prospecting: "Informações de Prospecção",
  messages: "Mensagens",
  settings: "Configurações",
};

export function AppShell({
  activeView,
  onNavigate,
  onLogout,
  compactMode = false,
  reduceMotion = false,
  accentColor = "red",
  accountLabel,
  reminderCount = 0,
  onGlobalSearch,
  onOpenReminders,
  children,
}: {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onLogout: () => void | Promise<void>;
  compactMode?: boolean;
  reduceMotion?: boolean;
  accentColor?: AccentColor;
  accountLabel?: string;
  reminderCount?: number;
  onGlobalSearch?: (query: string) => void;
  onOpenReminders?: () => void;
  children: ReactNode;
}) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState("");
  const accountName = accountLabel?.trim() || "Minha conta";
  const initial = accountName.charAt(0).toUpperCase();
  const mobileMenuButton = useRef<HTMLButtonElement>(null);
  const mobileDrawer = useRef<HTMLElement>(null);

  useEffect(() => {
    setMobileOpen(false);
  }, [activeView]);

  useEffect(() => {
    if (!mobileOpen) return;

    const media = window.matchMedia("(min-width: 901px)");
    if (media.matches) {
      setMobileOpen(false);
      return;
    }

    // Keep the main page from scrolling behind the mobile navigation.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    mobileDrawer.current?.querySelector<HTMLButtonElement>(".saas-mobile-close")?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setMobileOpen(false);
        return;
      }
      if (event.key !== "Tab") return;
      const focusables = mobileDrawer.current?.querySelectorAll<HTMLElement>(
        'button:not([disabled]), a[href], input:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables?.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };
    const onResize = () => {
      if (media.matches) setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    media.addEventListener("change", onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
      media.removeEventListener("change", onResize);
      mobileMenuButton.current?.focus();
    };
  }, [mobileOpen]);

  function navigate(view: AppView) {
    onNavigate(view);
    setMobileOpen(false);
  }

  const navigation = (
    <>
      <div className="saas-nav-scroll">
        <nav className="saas-nav" aria-label="Navegação principal">
          {NAV_ITEMS.map(item=>{
            const Icon=item.icon;const active=activeView===item.view;
            return <button key={item.view} type="button" className={active?"saas-nav-item active":"saas-nav-item"}
              aria-current={active?"page":undefined} onClick={()=>navigate(item.view)}>
              <Icon size={17} strokeWidth={1.8}/><span>{item.label}</span><i aria-hidden="true"/>
            </button>;
          })}
        </nav>
      </div>

      <div className="saas-sidebar-footer">
        <button
          type="button"
          className={"saas-footer-action"+(activeView==="settings"?" active":"")}
          aria-current={activeView==="settings"?"page":undefined}
          onClick={() => navigate("settings")}
        >
          <Settings size={17} />
          <span>Configurações</span>
        </button>
        <button
          type="button"
          className="saas-footer-action"
          onClick={() => void onLogout()}
        >
          <LogOut size={17} />
          <span>Sair</span>
        </button>
      </div>
    </>
  );

  return (
    <div className={"saas-shell"+(compactMode?" js-settings-compact":"")+(reduceMotion?" js-settings-remove-animations":"")}>
      <aside className="saas-sidebar">
        <button
          type="button"
          className="saas-brand"
          onClick={() => navigate("dashboard")}
          aria-label="Ir para o Dashboard"
        >
          <span className="saas-brand-mark">J</span>
          <span className="saas-brand-word">
            <span>Januario</span>
            <strong>Leads</strong>
          </span>
        </button>

        <div className="saas-sidebar-label">Workspace</div>
        {navigation}
      </aside>

      <header className="saas-mobile-header">
        <button
          type="button"
          className="saas-mobile-menu"
          ref={mobileMenuButton}
          onClick={() => setMobileOpen(true)}
          aria-label="Abrir menu"
          aria-expanded={mobileOpen}
        >
          <Menu size={19} />
        </button>
        <div className="saas-mobile-title">
          <span className="saas-brand-mark small">J</span>
          <div>
            <strong>{VIEW_TITLES[activeView]}</strong>
            <span>JanuarioLeads</span>
          </div>
        </div>
        <div className="jl-help-mobile-action">
          <WorkspaceGuide activeView={activeView} reduceMotion={reduceMotion} />
        </div>
      </header>

      {mobileOpen && (
        <div
          className="saas-mobile-backdrop"
          role="presentation"
          onMouseDown={() => setMobileOpen(false)}
        >
          <aside
            className="saas-mobile-drawer"
            ref={mobileDrawer}
            role="dialog"
            aria-modal="true"
            aria-label="Menu principal"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="saas-mobile-drawer-head">
              <div className="saas-brand compact">
                <span className="saas-brand-mark">J</span>
                <span className="saas-brand-word">
                  <span>Januario</span>
                  <strong>Leads</strong>
                </span>
              </div>
              <button
                type="button"
                className="saas-mobile-close"
                onClick={() => setMobileOpen(false)}
                aria-label="Fechar menu"
              >
                <X size={19} />
              </button>
            </div>
            <div className="saas-sidebar-label">Workspace</div>
            {navigation}
          </aside>
        </div>
      )}

      <div className="saas-main">
        <WorkspaceAmbientParticles accentColor={accentColor} reduceMotion={reduceMotion} />
        <div className="jl-topbar">
          {onGlobalSearch && (
            <form
              className="jl-topbar-search"
              role="search"
              onSubmit={(event) => {
                event.preventDefault();
                onGlobalSearch(globalQuery.trim());
              }}
            >
              <Search size={15} aria-hidden="true" />
              <input
                type="search"
                value={globalQuery}
                onChange={(event) => setGlobalQuery(event.target.value)}
                placeholder="Buscar em Meus Leads (empresa, cidade, nicho)"
                aria-label="Buscar em Meus Leads"
              />
            </form>
          )}
          <div className="jl-topbar-actions">
            <WorkspaceGuide activeView={activeView} reduceMotion={reduceMotion} />
            {onOpenReminders && reminderCount > 0 && (
              <button
                type="button"
                className="jl-topbar-bell"
                onClick={onOpenReminders}
                aria-label={`${reminderCount} acompanhamento${reminderCount === 1 ? "" : "s"} pendente${reminderCount === 1 ? "" : "s"}`}
              >
                <Bell size={16} aria-hidden="true" />
                <b>{reminderCount > 99 ? "99+" : reminderCount}</b>
              </button>
            )}
            <button
              type="button"
              className="jl-topbar-account"
              onClick={() => navigate("settings")}
              aria-label={`Conta: ${accountName}. Abrir configurações`}
            >
              <span className="jl-topbar-avatar" aria-hidden="true">{initial}</span>
              <span className="jl-topbar-name">{accountName}</span>
            </button>
          </div>
        </div>
        <div className="saas-main-inner"><WorkspaceMotionContext.Provider value={reduceMotion}>{children}</WorkspaceMotionContext.Provider></div>
      </div>
    </div>
  );
}
