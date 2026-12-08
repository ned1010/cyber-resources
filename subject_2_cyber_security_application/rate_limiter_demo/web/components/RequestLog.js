/* ---------------------------------------------------------------------------
 * Shared scrolling log of incoming requests, shown inside each demo's server
 * panel. One row per request: HTTP status, source IP, and the (password-masked)
 * payload. The no-limiter server logs only 200s; the rate-limiter server also
 * produces red "429 Too Many Requests" rows once an IP is over its limit.
 *
 * entries: [{ id, ip, status, ok, payload }] — newest first.
 * ------------------------------------------------------------------------- */
export default function RequestLog({ entries }) {
  return (
    <div className="req-log-wrap">
      <div className="req-log-head">Incoming requests</div>
      <ul className="req-log">
        {entries.length === 0 ? (
          <li className="req-empty">No requests yet — sign up or run the bot flood.</li>
        ) : (
          entries.map((e) => (
            <li key={e.id} className={`req-row ${e.ok ? "ok" : "blocked"}`}>
              <span className="req-status">
                {e.status} {e.ok ? "OK" : "Too Many Requests"}
              </span>
              <span className="req-ip">{e.ip}</span>
              <span className="req-payload">{e.payload}</span>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
