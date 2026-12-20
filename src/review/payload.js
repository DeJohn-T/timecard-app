// The Time Card <-> 5ivebot format: "tc1." + base64url(raw DEFLATE(UTF-8 JSON)), no padding.
// The bot side and the field list: tsbot/webapp.py in DeJohn-T/timesheet-bot.
import { deflateSync, inflateSync, strFromU8, strToU8 } from "fflate";

export const PREFIX = "tc1.";
export const MAX_SEND_BYTES = 4096; // Telegram.WebApp.sendData limit

function toB64url(bytes) {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s) {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  return Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));
}

export function pack(obj) {
  return PREFIX + toB64url(deflateSync(strToU8(JSON.stringify(obj)), { level: 9 }));
}

export function unpack(s) {
  if (typeof s !== "string" || !s.startsWith(PREFIX)) throw new Error("not a Time Card payload");
  return JSON.parse(strFromU8(inflateSync(fromB64url(s.slice(PREFIX.length)))));
}
