"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { api, getEmail, getToken, setSession } from "@/lib/api";
import { AlertTriangle, Check, Scale, Shield, Sparkles } from "@/components/icons";
import { Button, Field } from "@/components/ui";

type LoginResponse = { access_token: string; refresh_token: string; token_type: string };

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("owner@localhost.dev");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [expired, setExpired] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (getToken()) {
      router.replace("/");
      return;
    }
    const last = getEmail();
    if (last) setEmail(last);
    setExpired(new URLSearchParams(window.location.search).has("expired"));
  }, [router]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await api<LoginResponse>("/api/auth/login", {
        json: { email: email.trim(), password },
      });
      setSession(res.access_token, email.trim());
      router.replace("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed.");
      setLoading(false);
    }
  }

  return (
    <div className="auth">
      <aside className="auth__panel" aria-hidden="true">
        <div className="row" style={{ position: "relative", zIndex: 1 }}>
          <span className="brand__mark" style={{ width: 36, height: 36 }}>
            <Scale size={20} />
          </span>
          <span>
            <span className="brand__name" style={{ display: "block", color: "#fff" }}>
              LitigationOS
            </span>
            <span className="brand__sub">Case workspace</span>
          </span>
        </div>

        <div className="auth__hero">
          <div className="auth__kicker">Belgium-first · self-hosted</div>
          <h1 className="auth__headline">Every dispute, in one working file.</h1>
          <p className="auth__lead">
            Documents, evidence, timeline, deadlines and drafts live in a single case — with an agent that analyzes
            and researches, and a human who decides.
          </p>
          <div className="auth__points">
            <div className="auth__point">
              <Shield size={17} />
              <span>Originals are never modified; every fact links back to a document and page.</span>
            </div>
            <div className="auth__point">
              <Sparkles size={17} />
              <span>Nothing is sent, filed or approved without your explicit sign-off.</span>
            </div>
            <div className="auth__point">
              <Check size={17} />
              <span>Legal sources are first-class: JuPortal, Justel, EUR-Lex.</span>
            </div>
          </div>
        </div>

        <p className="auth__foot">Runs entirely on your machine — Docker · PostgreSQL · SeaweedFS</p>
      </aside>

      <section className="auth__form">
        <div className="auth__card">
          <div className="auth__brand">
            <span className="brand__mark" style={{ width: 34, height: 34 }}>
              <Scale size={19} />
            </span>
            <span className="brand__name">LitigationOS</span>
          </div>

          <h2 className="auth__title">Sign in</h2>
          <p className="auth__sub">Use the owner account created on first start.</p>

          {expired && !error && (
            <div className="auth__notice" style={{ marginTop: 18, marginBottom: 0 }}>
              <AlertTriangle size={16} />
              <span>Your session expired. Please sign in again.</span>
            </div>
          )}

          <form onSubmit={submit} className="auth__fields" autoComplete="on">
            <Field label="Email" htmlFor="email">
              <input
                id="email"
                name="email"
                type="email"
                className="input"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@localhost.dev"
                required
              />
            </Field>

            <Field label="Password" htmlFor="password">
              <input
                id="password"
                name="password"
                type="password"
                className="input"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </Field>

            {error && (
              <div className="auth__error" role="alert">
                <AlertTriangle size={16} />
                <span>{error}</span>
              </div>
            )}

            <Button type="submit" variant="primary" block loading={loading} style={{ height: 40 }}>
              {loading ? "Signing in…" : "Sign in"}
            </Button>
          </form>

          <p className="auth__hint">
            The account is seeded from <code className="mono">OWNER_EMAIL</code> and{" "}
            <code className="mono">OWNER_PASSWORD</code> in your <code className="mono">.env</code> the first time the
            backend starts.
          </p>
        </div>
      </section>
    </div>
  );
}
