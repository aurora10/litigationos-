"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { API_BASE, clearSession, getEmail, getToken, type Health } from "@/lib/api";
import { initials } from "@/lib/format";
import { Activity, Book, Folders, LogOut, Menu, Scale, X } from "./icons";

const NAV = [
  { href: "/", label: "Cases", icon: Folders, match: (p: string) => p === "/" || p.startsWith("/cases") },
  { href: "/logs", label: "Activity log", icon: Activity, match: (p: string) => p.startsWith("/logs") },
];

function useApiHealth(): "ok" | "degraded" | "offline" {
  const [state, setState] = useState<"ok" | "degraded" | "offline">("offline");

  useEffect(() => {
    let alive = true;
    const check = async () => {
      try {
        const res = await fetch(`${API_BASE}/health`, { cache: "no-store" });
        const body = (await res.json()) as Health;
        if (!alive) return;
        setState(body.status === "ok" ? "ok" : "degraded");
      } catch {
        if (alive) setState("offline");
      }
    };
    check();
    const id = window.setInterval(check, 30000);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, []);

  return state;
}

const STATUS_COPY: Record<string, string> = {
  ok: "API connected",
  degraded: "API degraded",
  offline: "API offline",
};

export default function Shell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [ready, setReady] = useState(false);
  const [email, setEmail] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(false);
  const health = useApiHealth();

  useEffect(() => {
    if (!getToken()) {
      router.replace("/login");
      return;
    }
    setEmail(getEmail());
    setReady(true);

    const onUnauthorized = () => {
      clearSession();
      router.replace("/login?expired=1");
    };
    window.addEventListener("litos:unauthorized", onUnauthorized);
    return () => window.removeEventListener("litos:unauthorized", onUnauthorized);
  }, [router]);

  useEffect(() => {
    setDrawer(false);
  }, [pathname]);

  if (!ready) {
    return (
      <div className="loading-screen">
        <span className="spinner spinner--lg" aria-label="Loading" />
      </div>
    );
  }

  const signOut = () => {
    clearSession();
    router.replace("/login");
  };

  return (
    <div className="app">
      <div className={`drawer-scrim ${drawer ? "drawer-scrim--open" : ""}`} onClick={() => setDrawer(false)} />

      <aside className={`sidebar ${drawer ? "sidebar--open" : ""}`} aria-label="Main navigation">
        <Link href="/" className="sidebar__brand">
          <span className="brand__mark">
            <Scale size={19} />
          </span>
          <span>
            <span className="brand__name" style={{ display: "block" }}>
              LitigationOS
            </span>
            <span className="brand__sub">Case workspace</span>
          </span>
        </Link>

        <div className="sidebar__label">Workspace</div>
        <nav className="sidebar__nav">
          {NAV.map((item) => {
            const active = item.match(pathname);
            const Glyph = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`navlink ${active ? "navlink--active" : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <span className="navlink__icon">
                  <Glyph size={18} />
                </span>
                {item.label}
              </Link>
            );
          })}
          <a className="navlink" href={`${API_BASE}/docs`} target="_blank" rel="noreferrer">
            <span className="navlink__icon">
              <Book size={18} />
            </span>
            API reference
          </a>
        </nav>

        <div className="sidebar__foot">
          <div className={`status status--${health === "ok" ? "ok" : health === "degraded" ? "warn" : "err"}`}>
            <span className="status__dot" />
            {STATUS_COPY[health]}
          </div>

          <div className="user">
            <span className="user__avatar">{initials(email)}</span>
            <span className="grow" style={{ minWidth: 0 }}>
              <span className="user__mail" title={email ?? ""} style={{ display: "block" }}>
                {email ?? "Signed in"}
              </span>
              <span className="user__role">Owner</span>
            </span>
            <button type="button" className="iconbtn" onClick={signOut} title="Sign out" aria-label="Sign out">
              <LogOut size={17} />
            </button>
          </div>
        </div>
      </aside>

      <div className="shell-main">
        <div className="mobilebar">
          <button
            type="button"
            className="iconbtn"
            onClick={() => setDrawer((v) => !v)}
            aria-label={drawer ? "Close navigation" : "Open navigation"}
            aria-expanded={drawer}
          >
            {drawer ? <X size={19} /> : <Menu size={19} />}
          </button>
          <span className="mobilebar__brand">
            <span className="brand__mark" style={{ width: 26, height: 26, borderRadius: 8 }}>
              <Scale size={15} />
            </span>
            LitigationOS
          </span>
        </div>
        <main className="page">{children}</main>
      </div>
    </div>
  );
}
