"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import SignupForm from "@/components/SignupForm";
import RequestLog from "@/components/RequestLog";
import { botPayload, fmtPayload } from "@/lib/payload";

/* ---------------------------------------------------------------------------
 * LANDING PAGE — DDoS demo (no rate limiter).  SCAFFOLD.
 * The unprotected server is the first thing visitors see. Left = the shared
 * sign-up form (client/bot), right = the server. Each sign-up / flooded request
 * is a real POST to /api/no-limit/request and the counter reflects the server's
 * running total — nothing is ever rejected, and every request lands in the log.
 * ------------------------------------------------------------------------- */
const CLIENT_IP = "203.0.113.7";    // simulated client IP (RFC 5737 TEST-NET-3)
const SERVER_IP = "198.51.100.42";  // simulated server IP (RFC 5737 TEST-NET-2)

export default function Home() {
  const [count, setCount] = useState(0);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState([]);
  const idRef = useRef(0);

  function addLog(entry) {
    idRef.current += 1;
    const id = idRef.current;
    setLog((prev) => [{ id, ...entry }, ...prev].slice(0, 100));
  }

  async function hit(payload) {
    const res = await fetch("/api/no-limit/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clientIp: CLIENT_IP, payload }),
    });
    const data = await res.json();
    setCount(data.count);
    // No limiter -> every request is accepted (200).
    addLog({ ip: CLIENT_IP, status: 200, ok: true, payload: fmtPayload(payload) });
    return data.count;
  }

  // Sign-up = one real request. The unprotected server accepts every one.
  async function onSignup({ username, password }) {
    setBusy(true);
    const n = await hit({ username, password });
    setBusy(false);
    return { ok: true, text: `✓ Account “${username}” accepted — request #${n}, nothing stopped it.` };
  }

  async function flood(n = 50) {
    setBusy(true);
    for (let i = 0; i < n; i++) {
      await hit(botPayload());
      await new Promise((r) => setTimeout(r, 20));
    }
    setBusy(false);
  }

  async function reset() {
    await fetch("/api/no-limit/reset", { method: "POST" });
    setCount(0);
    setLog([]);
  }

  const overloaded = count >= 50;

  return (
    <>
      <section className="banner">
        <div className="container">
          <h1>Rate Limiting &amp; DDoS — See It Happen</h1>
          <p>
            This server has <strong>no rate limter</strong> to block massive number of requests, which exactly how denial-of-service attack overwhelms an unprotected service.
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
              onFlood={() => flood(50)}
              onReset={reset}
              floodLabel="Bot flood ×50"
            />

            {/* MIDDLE — the path (animation lands here next phase) */}
            <div className="wire" aria-hidden="true" />

            {/* RIGHT — server */}
            <div className="node" style={overloaded ? { borderColor: "var(--warn)" } : null}>
              <div className="node-head">
                <span className="role">Server · no limiter</span>
                <span className="ip-badge server-ip">IP {SERVER_IP}</span>
              </div>
              <h3>🖥️ {overloaded ? "⚠ OVERLOADED" : "Accepting all"}</h3>
              <div className="counter" style={{ marginTop: 12 }}>{count}</div>
              <div className="counter-label">requests received (all accepted)</div>

              <RequestLog entries={log} />
            </div>
          </div>

          {/* <div className="next-step">
            <p>
              See how an unprotected server just keeps accepting? Now add a
              limiter and replay the same flood.
            </p>
            <Link className="btn btn-primary go" href="/with-rate-limit">
              Try the limiter →
            </Link>
          </div> */}
{/*
          <div className="scaffold-note">
            <strong>Scaffold:</strong> requests are real (Next → Express on :4000).
            Next phase: animate a packet along the wire for each request, and make
            the server visibly heat up as the flood grows.
          </div> */}
        </div>
      </section>
    </>
  );
}
