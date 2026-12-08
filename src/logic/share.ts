// Trial of the Horde results travel in the URL hash, so a link can show someone's score without a server.
// A small checksum stops casual hand-editing; it is a joke, not security.

export interface TrialResult {
  score: number;
  answered: number;
  name: string;
  /** YYYY-MM-DD */
  date: string;
}

const VERSION = 1;
const MAX_NAME = 24;

function checksum(text: string): string {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return (hash % 1_679_616).toString(36).padStart(4, '0');
}

function toBase64Url(text: string): string {
  const bytes = new TextEncoder().encode(text);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(text: string): string {
  const padded = text.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((text.length + 3) % 4);
  const binary = atob(padded);
  const bytes = Uint8Array.from(binary, (char) => char.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function cleanName(name: string): string {
  return name.replace(/[\u0000-\u001f]/g, '').trim().slice(0, MAX_NAME);
}

export function encodeResult(result: TrialResult): string {
  const fields = [VERSION, result.score, result.answered, cleanName(result.name), result.date];
  const body = JSON.stringify(fields);
  return toBase64Url(JSON.stringify([...fields, checksum(body)]));
}

export function decodeResult(code: string): TrialResult | null {
  try {
    const parsed: unknown = JSON.parse(fromBase64Url(code));
    if (!Array.isArray(parsed) || parsed.length !== 6) return null;
    const [version, score, answered, name, date, sum] = parsed as unknown[];
    if (version !== VERSION) return null;
    if (!Number.isInteger(score) || !Number.isInteger(answered)) return null;
    if ((score as number) < 0 || (answered as number) < (score as number) || (answered as number) > 500) return null;
    if (typeof name !== 'string' || typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
    if (sum !== checksum(JSON.stringify([version, score, answered, name, date]))) return null;
    return { score: score as number, answered: answered as number, name: cleanName(name), date };
  } catch {
    return null;
  }
}
