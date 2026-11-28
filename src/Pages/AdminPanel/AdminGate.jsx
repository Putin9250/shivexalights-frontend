import React, { useEffect, useMemo, useRef, useState } from "react";
import axios from "axios";
import { API_URL } from "../../config/api";
import BrandLogo from "../../../Images/shivexa-lighting-logo.png";
import ShowroomImage from "../../../Images/shivexa-showroom-hero.jpeg";
import "./AdminGate.scss";

export default function AdminGate({ Dashboard }) {
  const [session, setSession] = useState(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const submitting = useRef(false);

  const api = useMemo(() => {
    if (!session) return null;
    const client = axios.create({ baseURL: API_URL, headers: { Authorization: "Bearer " + session.token } });
    client.interceptors.response.use(undefined, (failure) => {
      if (failure.response?.status === 401) setSession((current) => current === session ? null : current);
      return Promise.reject(failure);
    });
    return client;
  }, [session]);

  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(() => {
      setError("Your admin session expired. Sign in again.");
      setSession(null);
    }, session.expiresIn * 1000);
    return () => window.clearTimeout(timer);
  }, [session]);

  async function login(event) {
    event.preventDefault();
    if (submitting.current) return;
    submitting.current = true;
    setPending(true);
    setError("");
    try {
      const { data } = await axios.post(API_URL + "/admin/login", { email: email.trim(), password }, { timeout: 15000 });
      if (typeof data.token !== "string" || !Number.isFinite(data.expiresIn)) throw new Error();
      setSession(data);
    } catch (problem) {
      setError(problem.response?.data?.error || "Could not sign in. Try again.");
    } finally {
      setPassword("");
      setShowPassword(false);
      setPending(false);
      submitting.current = false;
    }
  }

  async function logout() {
    setSession(null);
    setError("");
    try {
      await api.post("/admin/logout", null, { timeout: 8000 });
    } catch {
      // The browser has cleared access. The server session also expires.
    }
  }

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
            <button type="submit" className="login-btn" disabled={pending}>{pending ? "Signing in…" : "Sign in"}</button>
          </form>
          <a className="login-store-link" href="/">View storefront</a>
        </div>
      </section>
    </main>
  );
}
