import { useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, Loader2, LockKeyhole, Mail, ShieldCheck } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { AuroraBackdrop } from "./AuroraBackdrop";
import { getValidSession, signIn } from "../../lib/auth";

export function UnifiedAuthPage() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    void getValidSession().then((session) => {
      if (active && session) void navigate({ to: "/app", replace: true });
    }).catch(() => {});
    return () => { active = false; };
  }, [navigate]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");
    setBusy(true);
    try {
      const result = await signIn(email.trim(), password);
      if (!result.ok) { setError(result.message); return; }
      await navigate({ to: "/app", replace: true });
    } catch {
      setError("Não foi possível conectar. Verifique sua conexão e tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="jl-auth-shell jl-signup-page jl-unified-auth">
      <AuroraBackdrop />
      <div className="jl-signup-container">
        <div className="jl-signup-brand"><span>Januário <strong>Leads</strong></span></div>
        <span className="jl-signup-safe-badge">WORKSPACE PRIVADO</span>
        <section className="jl-signup-card" aria-label="Acesso privado ao Januário Leads">
          <div className="jl-signup-intro"><div>
            <h1>Acesse seu espaço de trabalho.</h1>
            <p>Entre com seu e-mail e senha para acompanhar seus leads.</p>
          </div></div>
          <form className="jl-signup-form" onSubmit={(event) => void submit(event)}>
            <label className="jl-signup-field">
              <span>E-mail</span>
              <div className="jl-signup-control">
                <Mail size={17} aria-hidden="true" />
                <input type="email" name="email" autoComplete="email" required maxLength={320}
                  placeholder="seu@email.com" value={email} onChange={(event) => setEmail(event.target.value)} />
              </div>
            </label>
            <label className="jl-signup-field">
              <span>Senha</span>
              <div className="jl-signup-control">
                <LockKeyhole size={17} aria-hidden="true" />
                <input type={showPassword ? "text" : "password"} name="password"
                  autoComplete="current-password" required placeholder="Sua senha"
                  value={password} onChange={(event) => setPassword(event.target.value)} />
                <button type="button" className="jl-signup-eye"
                  aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
                  onClick={() => setShowPassword((old) => !old)}>
                  {showPassword ? <EyeOff size={17} aria-hidden="true" /> : <Eye size={17} aria-hidden="true" />}
                </button>
              </div>
            </label>
            {error && <p className="jl-signup-error" role="alert">{error}</p>}
            <button className="jl-signup-primary" type="submit" disabled={busy}>
              {busy ? <Loader2 size={18} className="jl-auth-spinner" aria-hidden="true" /> : <LockKeyhole size={18} aria-hidden="true" />}
              {busy ? "Entrando..." : "Entrar"}
            </button>
          </form>
          <div className="jl-signup-security">
            <ShieldCheck size={17} aria-hidden="true" />
            <span>Acesso exclusivo para contas autorizadas.</span>
          </div>
        </section>
      </div>
    </main>
  );
}
