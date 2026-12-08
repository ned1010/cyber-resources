"use client";

import { useEffect, useRef, useState } from "react";
import SignupForm from "@/components/SignupForm";
import RequestLog from "@/components/RequestLog";
import { botPayload, fmtPayload } from "@/lib/payload";

/* ---------------------------------------------------------------------------
 * PAGE 2 — Customizable rate-limiter demo.  SCAFFOLD.
 * Left = the shared sign-up form (client/bot); right = the server with the
 * limiter controls. Submitting the form is one real POST to
 * /api/rate-limit/request that comes back 200 (accepted) or 429 (blocked); the
 * bot-flood button replays that request many times. The shield + bounce-off
 * animation is the next phase.
 * ------------------------------------------------------------------------- */
const CLIENT_IP = "203.0.113.7";    // simulated client IP (RFC 5737 TEST-NET-3)
const SERVER_IP = "198.51.100.42";  // simulated server IP (RFC 5737 TEST-NET-2)

export default function WithRateLimit() {
  const [enabled, setEnabled] = useState(true);
  const [limit, setLimit] = useState(10);
  const [accepted, setAccepted] = useState(0);
  const [blocked, setBlocked] = useState(0);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState([]);
  const idRef = useRef(0);

  function addLog(entry) {
    idRef.current += 1;
    const id = idRef.current;
    setLog((prev) => [{ id, ...entry }, ...prev].slice(0, 100));
  }

  // Load the current server config on mount.
  useEffect(() => {
    fetch("/api/rate-limit/config")
      .then((r) => r.json())
      .then((c) => { setEnabled(c.enabled); setLimit(c.limitPerMin); })
      .catch(() => {});
  }, []);

  async function applyConfig() {
    await fetch("/api/rate-limit/config", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled, limitPerMin: Number(limit) }),
    });
    await reset();
  }

  async function hit(payload) {
    const res = await fetch("/api/rate-limit/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientIp: CLIENT_IP, payload }),
    });
    const data = await res.json();
    setAccepted(data.accepted);
    setBlocked(data.blocked);
    // 200 = accepted, 429 = blocked by the limiter.
    addLog({ ip: CLIENT_IP, status: res.status, ok: res.status !== 429, payload: fmtPayload(payload) });
    return { status: res.status, data };
  }

  // Sign-up = one real request from this IP; 200 = created, 429 = blocked.
  async function onSignup({ username, password }) {
    setBusy(true);
    const { status } = await hit({ username, password });
    setBusy(false);
    if (status === 429) {
      return { ok: false, text: "429 Too Many Requests — the limiter blocked this sign-up." };
    }
    return { ok: true, text: `✓ Account “${username}” created (200 OK).` };
  }

  async function flood(n = 30) {
    setBusy(true);
    for (let i = 0; i < n; i++) {
      await hit(botPayload());
      await new Promise((r) => setTimeout(r, 30));
    }
    setBusy(false);
  }

  async function reset() {
    await fetch("/api/rate-limit/reset", { method: "POST" });
    setAccepted(0);
    setBlocked(0);
    setLog([]);
  }

  return (
    <>
      <section className="banner">
        <div className="container">
          <h1>Rate Limiter</h1>
          <p>
            Set how many requests per minute each IP may send. Beyond that, the
            server replies <strong>429 Too Many Requests</strong>. Sign up once
            yourself, then unleash the bot flood and replay it to feel the
            difference.
          </p>
        </div>
      </section>

      <section className="demo-section">
        <div className="container">
          <div className="stage">
            {/* LEFT — shared client sign-up form */}
            <SignupForm
              clientIp={CLIENT_IP}
              busy={busy}
              onSignup={onSignup}
              onFlood={() => flood(30)}
              onReset={reset}
              floodLabel="Bot flood ×30"
            />

            {/* MIDDLE — the path / shield (animation lands here next phase) */}
            <div className="wire" aria-hidden="true" />

            {/* RIGHT — server with limiter controls */}
            <div className="node">
              <div className="node-head">
                <span className="role">Server · limiter</span>
                <span className="ip-badge server-ip">IP {SERVER_IP}</span>
              </div>
              <h3>🛡️ {enabled ? "Limiter ON" : "Limiter OFF"}</h3>

              <div className="controls">
                <label>
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => setEnabled(e.target.checked)}
                  /> Enable
                </label>
                <label>
                  Req / min:
                  <input
                    type="number"
                    min="1"
                    value={limit}
                    onChange={(e) => setLimit(e.target.value)}
                  />
                </label>
                <button className="btn btn-primary" onClick={applyConfig} disabled={busy}>Apply</button>
              </div>

              <div style={{ display: "flex", gap: 28, marginTop: 18 }}>
                <div>
                  <div className="counter ok">{accepted}</div>
                  <div className="counter-label">accepted (200)</div>
                </div>
                <div>
                  <div className="counter">{blocked}</div>
                  <div className="counter-label">blocked (429)</div>
                </div>
              </div>

              <RequestLog entries={log} />
            </div>
          </div>

          {/* <div className="scaffold-note">
            <strong>Scaffold:</strong> the toggle and req/min input drive the real
            Express limiter; responses are real 200/429s. Next phase: a shield in
            front of the server that lets accepted packets through and bounces the
            blocked ones back with a 429 tag.
          </div> */}
        </div>
      </section>
    </>
  );
}
