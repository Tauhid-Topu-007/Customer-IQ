import { useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { errMsg } from "../services/api.js";
import { Notice } from "../components/ui.jsx";

export default function Login() {
  const { user, login, register } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState("login");
  const [f, setF] = useState({ name: "", email: "", password: "", organizationName: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  if (user) return <Navigate to="/" replace />;
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit(e) {
    e.preventDefault(); setErr(""); setBusy(true);
    try { await (mode === "login" ? login({ email: f.email, password: f.password }) : register(f)); nav("/"); }
    catch (x) { setErr(errMsg(x)); } finally { setBusy(false); }
  }

  return (
    <div className="grid min-h-screen md:grid-cols-2">
      <div className="flex flex-col justify-center bg-pine-dark px-8 py-12 text-white md:px-16">
        <h1 className="font-display text-4xl font-bold md:text-5xl">Know which customers will leave, buy again, or be worth keeping.</h1>
        <p className="mt-4 max-w-md text-white/80">CustomerIQ turns your customer records into churn risk, repeat-purchase odds and future value, and shows the factors behind every score.</p>
      </div>
      <div className="flex items-center px-8 py-12 md:px-16">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4">
          <h2 className="text-2xl font-semibold">{mode === "login" ? "Sign in" : "Create your workspace"}</h2>
          {err && <Notice kind="error">{err}</Notice>}
          {mode === "register" && (<>
            <div><label className="label" htmlFor="name">Your name</label><input id="name" className="field" required value={f.name} onChange={set("name")} /></div>
            <div><label className="label" htmlFor="org">Organization</label><input id="org" className="field" value={f.organizationName} onChange={set("organizationName")} /></div>
          </>)}
          <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="field" required value={f.email} onChange={set("email")} /></div>
          <div><label className="label" htmlFor="pw">Password</label><input id="pw" type="password" minLength={8} className="field" required value={f.password} onChange={set("password")} /></div>
          <button className="btn w-full" disabled={busy}>{mode === "login" ? "Sign in" : "Create workspace"}</button>
          <button type="button" className="text-sm text-pine underline" onClick={() => setMode(mode === "login" ? "register" : "login")}>
            {mode === "login" ? "New here? Create a workspace" : "Have an account? Sign in"}
          </button>
        </form>
      </div>
    </div>
  );
}
