import { AUTH_STYLES } from "../lib/route-styles";
import { createFileRoute } from "@tanstack/react-router";
import { UnifiedAuthPage } from "../components/auth/UnifiedAuthPage";

export const Route = createFileRoute("/login")({
  head: () => ({
    links: [...AUTH_STYLES],
    meta: [
      { title: "Entrar | Januário Leads" },
      { name: "robots", content: "noindex,nofollow,noarchive" },
    ],
  }),
  component: UnifiedAuthPage,
});
