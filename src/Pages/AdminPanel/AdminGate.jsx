import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { API_URL } from "../../config/api";
import BrandLogo from "../../../Images/shivexa-lighting-logo.png";
import ShowroomImage from "../../../Images/shivexa-showroom-hero.jpeg";
import "./AdminGate.scss";

const ADMIN_SESSION_KEY = "shivexa.adminSession";

function savedAdminSession() {
  try {
    const value = JSON.parse(window.sessionStorage.getItem(ADMIN_SESSION_KEY) || "null");
    if (!value) return null;
    if (/^[a-f0-9]{64}$/.test(value.token) && Number.isFinite(value.expiresAt) && value.expiresAt > Date.now()) {
      return value;
    }
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
  } catch {
    // Browsers can block tab storage.
  }
  return null;
}
export default function AdminGate({ Dashboard }) {
  const [savedSession] = useState(savedAdminSession);
  const [session, setSession] = useState(null);
  const [checking, setChecking] = useState(Boolean(savedSession));
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [retryAt, setRetryAt] = useState(0);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  useEffect(() => {
    if (!savedSession) return;
    let cancelled = false;
    axios.get(API_URL + "/admin/session", {
      headers: { Authorization: "Bearer " + savedSession.token },
      timeout: 10000,
    }).then(({ data }) => {
      if (cancelled) return;
      if (!Number.isFinite(data.expiresIn) || data.expiresIn <= 0) throw new Error("Session expired");
      const restored = { token: savedSession.token, expiresAt: Date.now() + data.expiresIn * 1000 };
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(restored));
      setSession(restored);
    }).catch((problem) => {
      if (cancelled) return;
      if (problem.response?.status === 401 || problem.message === "Session expired") {
        window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
        setError("Your admin session expired. Sign in again.");
      } else {
        setError("Could not restore your admin session. Refresh to try again.");
      }
    }).finally(() => {
      if (!cancelled) setChecking(false);
    });
    return () => { cancelled = true; };
  }, [savedSession]);

  const api = useMemo(() => {
    if (!session) return null;
    const client = axios.create({ baseURL: API_URL, headers: { Authorization: "Bearer " + session.token } });
    client.interceptors.response.use(undefined, (failure) => {
      if (failure.response?.status === 401) {
        if (savedAdminSession()?.token === session.token) window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
        setSession((current) => current?.token === session.token ? null : current);
        setError("Your admin session expired. Sign in again.");
      }
      return Promise.reject(failure);
    });
    return client;
  }, [session]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(() => {
      if (savedAdminSession()?.token === session.token) window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
      setError("Your admin session expired. Sign in again.");
      setSession((current) => current?.token === session.token ? null : current);
    }, Math.max(0, session.expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [session]);

  useEffect(() => {
    if (!retryAt) return;
    const timer = window.setTimeout(() => {
      setRetryAt(0);
      setError("");
    }, Math.max(0, retryAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [retryAt]);

  async function login(event) {
    event.preventDefault();
    if (submitting.current || retryAt > Date.now()) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      const { data } = await axios.post(API_URL + "/admin/login", { email: email.trim(), password }, { timeout: 15000 });
      if (!/^[a-f0-9]{64}$/.test(data.token) || !Number.isFinite(data.expiresIn) || data.expiresIn <= 0) throw new Error();
      const nextSession = { token: data.token, expiresAt: Date.now() + data.expiresIn * 1000 };
      window.sessionStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(nextSession));
      setSession(nextSession);
    } catch (problem) {
      const waitSeconds = Number(problem.response?.headers?.["retry-after"]);
      if (problem.response?.status === 429 && Number.isFinite(waitSeconds) && waitSeconds > 0) {
        const availableAt = Date.now() + Math.ceil(waitSeconds) * 1000;
        setRetryAt(availableAt);
        const time = new Date(availableAt).toLocaleTimeString(undefined, {
          hour: "numeric", minute: "2-digit", second: "2-digit",
        });
        setError(`Too many sign-in attempts. Try again at ${time}.`);
      } else {
        setError(problem.response?.data?.error || "Could not sign in. Try again.");
      }
    } finally {
      setPassword("");
      setShowPassword(false);
      setPending(false);
      submitting.current = false;
    }
  }

  async function logout() {
    window.sessionStorage.removeItem(ADMIN_SESSION_KEY);
    setSession(null);
    setError("");
    try {
      await api.post("/admin/logout", null, { timeout: 8000 });
    } catch {
      // The browser has cleared access. The server session also expires.
    }
  }

  if (checking) return <main className="admin-session-check" role="status">Checking admin session…</main>;
  if (api) return <Dashboard api={api} onLogout={logout} />;

  return (
    <main className="admin-login">
      <header className="login-brand">
        <img className="login-logo" src={BrandLogo} width="40" height="40" alt="" />
        <span>Shivexa Lighting</span>
      </header>

      <div className="login-intro">
        <div>
          <h2 className="login-intro-title">Manage your lighting store</h2>
          <p>Update your catalog, fulfil customer orders, and publish storefront content from one place.</p>
        </div>
        <picture>
          <source media="(min-width: 761px)" srcSet={ShowroomImage} />
          <img className="login-showroom" width="1600" height="900" alt="" />
        </picture>
      </div>

      <section className="login-form-panel" aria-labelledby="admin-sign-in">
        <div className="login-form">
          <header className="login-form-header">
            <h1 id="admin-sign-in">Sign in to admin</h1>
            <p>Use your Shivexa Lighting admin credentials.</p>
          </header>
          <form onSubmit={login}>
            <div>
              <label htmlFor="admin-email">Email address</label>
              <input id="admin-email" name="email" type="email" autoComplete="username" required maxLength={254}
                value={email} onChange={(event) => setEmail(event.target.value)} />
            </div>
            <div>
              <label htmlFor="admin-password">Password</label>
              <div className="admin-password-input">
                <input id="admin-password" name="password" type={showPassword ? "text" : "password"} autoComplete="current-password"
                  required maxLength={256} value={password} onChange={(event) => setPassword(event.target.value)} />
                <button type="button" aria-controls="admin-password" onClick={() => setShowPassword((visible) => !visible)}>
                  {showPassword ? "Hide password" : "Show password"}
                </button>
              </div>
            </div>
            {error && <p className="login-error" role="alert">{error}</p>}
            <button type="submit" className="login-btn" disabled={pending || Boolean(retryAt)}>{pending ? "Signing in…" : "Sign in"}</button>
          </form>
          <a className="login-store-link" href={import.meta.env.BASE_URL}>View storefront</a>
        </div>
      </section>
    </main>
  );
}
