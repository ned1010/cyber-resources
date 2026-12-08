/* Tiny helpers shared by both demos for the incoming-request log. */

// A fake sign-up payload for one flood "bot".
export function botPayload() {
  const id = Math.floor(1000 + Math.random() * 9000);
  return { username: `bot_${id}`, password: "hunter2" };
}

// Compact JSON for the log row, with the password masked.
export function fmtPayload(p) {
  if (!p) return "{}";
  const masked = { ...p };
  if ("password" in masked) masked.password = "••••••";
  return JSON.stringify(masked);
}
