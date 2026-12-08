"use client";

import { useState } from "react";

/* ---------------------------------------------------------------------------
 * Shared "client" card — a real-looking sign-up form plus bot-flood / reset
 * controls. Used by BOTH demos (DDoS and rate-limiter) so the client side
 * looks identical; only the server behaviour differs.
 *
 * The parent supplies:
 *   clientIp   – sample IP shown in the badge
 *   busy       – disables the controls while a request batch is running
 *   onSignup   – async ({ username }) => ({ ok, text }); performs the real
 *                request and returns the message to show under the form
 *   onFlood    – click handler for the bot-flood button
 *   onReset    – click handler for reset (the form clears its own message too)
 *   floodLabel – label for the bot-flood button
 * ------------------------------------------------------------------------- */
export default function SignupForm({
  clientIp,
  busy,
  onSignup,
  onFlood,
  onReset,
  floodLabel = "🤖 Bot flood",
}) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [msg, setMsg] = useState(null); // { ok: boolean, text: string }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!username || !password || !confirm) {
      setMsg({ ok: false, text: "Fill in every field to sign up." });
      return;
    }
    if (password !== confirm) {
      setMsg({ ok: false, text: "Passwords don’t match." });
      return;
    }
    const result = await onSignup({ username, password });
    if (result) setMsg(result);
  }

  function handleReset() {
    setMsg(null);
    onReset();
  }

  return (
    <div className="node">
      <div className="node-head">
        <span className="role">Client</span>
        <span className="ip-badge">IP {clientIp}</span>
      </div>
      <h3>👤 Create your account</h3>

      <form className="signup-form" onSubmit={handleSubmit}>
        <label>
          Username
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="jane_doe"
            autoComplete="off"
          />
        </label>
        <label>
          Password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
          />
        </label>
        <label>
          Confirm password
          <input
            type="password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            placeholder="••••••••"
            autoComplete="new-password"
          />
        </label>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          Sign up
        </button>
      </form>

      {msg && <div className={`form-msg ${msg.ok ? "ok" : "err"}`}>{msg.text}</div>}

      <div className="controls bot-row">
        <button className="btn btn-attack" onClick={onFlood} disabled={busy}>
          {floodLabel}
        </button>
        <button className="btn btn-ghost" onClick={handleReset} disabled={busy}>
          ↺ Reset
        </button>
      </div>
    </div>
  );
}
