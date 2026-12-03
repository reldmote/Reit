export const RPI_STORAGE_KEY = "ripor_rpi_registry_v1";
export const RPI_SETTINGS_STORAGE_KEY = "ripor_settings_v1";
export const RIPOR_FOLDER_URL = "https://drive.google.com/drive/folders/1yO6cWFUxQD8t6dRhP7gf1CShfMIpj__h";

const STRICT_RPI_REGEX = /^rpi-[0-9a-f]{16,}$/;

export function isValidRpiKey(key) {
  if (typeof key !== "string") return false;
  const trimmed = key.trim();
  if (trimmed.toLowerCase() === "rpi-any") return false;
  const parts = trimmed.split("-");
  if (parts.length !== 2 || parts[0] !== "rpi") return false;
  return STRICT_RPI_REGEX.test(trimmed);
}

function bytesToBase64Url(bytes) {
  let bin = "";
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(b64) {
  const norm = b64.replace(/-/g, "+").replace(/_/g, "/");
  const pad = norm.length % 4 === 0 ? "" : "=".repeat(4 - (norm.length % 4));
  const bin = atob(norm + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

async function sha256Hex(str) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(str));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");
}

export async function createRpiPackage(kind, payload) {
  const jsonStr = JSON.stringify({ kind, payload, ts: Date.now() });
  const rawBytes = new TextEncoder().encode(jsonStr);
  const encoded = bytesToBase64Url(rawBytes);

  const digest = await sha256Hex(`${kind}:${jsonStr}`);
  const isLargeCode = kind === "CODE-RPI" && new TextEncoder().encode(payload?.code || "").length > 50;
  const hexLen = isLargeCode ? 40 : 16;
  const key = `rpi-${digest.slice(0, hexLen)}`;

  if (!isValidRpiKey(key)) {
    throw new Error("Generated key failed strict RPI format validation.");
  }

  const entry = { key, kind, payload, encoded, byteLength: rawBytes.length };
  saveRpiToRegistry(entry);
  return entry;
}

export function saveRpiToRegistry(entry) {
  if (!entry || !isValidRpiKey(entry.key)) return;
  const reg = loadRpiRegistry();
  reg[entry.key] = {
    kind: entry.kind,
    payload: entry.payload,
    encoded: entry.encoded,
    byteLength: entry.byteLength || 0
  };
  localStorage.setItem(RPI_STORAGE_KEY, JSON.stringify(reg));
}

export function loadRpiRegistry() {
  try {
    return JSON.parse(localStorage.getItem(RPI_STORAGE_KEY) || "{}");
  } catch (_) {
    return {};
  }
}

export function decodeRpiFromTokenOrRegistry(rpiKeyOrBundle) {
  const trimmed = (rpiKeyOrBundle || "").trim();

  if (trimmed.includes(":")) {
    const [keyPart, b64Part] = trimmed.split(":");
    if (!isValidRpiKey(keyPart)) {
      throw new Error("Invalid RPI key format. Example: rpi-1234567890abcdef");
    }
    const jsonStr = new TextDecoder().decode(base64UrlToBytes(b64Part));
    const parsed = JSON.parse(jsonStr);
    const entry = { key: keyPart, kind: parsed.kind, payload: parsed.payload };
    saveRpiToRegistry(entry);
    return entry;
  }

  if (!isValidRpiKey(trimmed)) {
    throw new Error("Invalid RPI key. Must be rpi-<hex> (cannot be rpi-any or rpi-x-y).");
  }

  const reg = loadRpiRegistry();
  if (!reg[trimmed]) {
    throw new Error(`RPI "${trimmed}" was not found locally. Paste the full rpi-<hex>:<data> share token if importing from another device.`);
  }
  return { key: trimmed, ...reg[trimmed] };
}

export function formatShareableRpi(entry) {
  return `${entry.key}:${entry.encoded}`;
}

export async function derivePasswordFromBackupRpi(rpiKeyOrBundle) {
  const entry = decodeRpiFromTokenOrRegistry(rpiKeyOrBundle);
  if (entry.kind !== "BACKUP-RPI") {
    throw new Error(`Expected BACKUP-RPI, got ${entry.kind || "unknown"}.`);
  }
  const secret = entry.payload?.password ?? entry.payload?.backupCode ?? "";
  if (!secret) {
    throw new Error("BACKUP-RPI does not contain a valid password/backup secret.");
  }
  return await sha256Hex(`ripor-backup-rpi:${secret}`);
}
