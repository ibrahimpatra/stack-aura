// Saves a lead (name + phone) into Firestore "leads" (Admin → Assistant → Leads).
// Also finds a phone number typed inside a normal chat message, so a visitor who just writes
// "my number is 6652 3937" in the chat is saved too (no form needed).
import { normalizePhone, toAsciiDigits } from './phone';

const seen = new Map(); // phone -> time, so the same number is not saved twice in a row by one server instance

export function findPhone(text = '') {
  const t = toAsciiDigits(String(text));
  const re = /(?:\+|00)?\d[\d\s().-]{5,20}\d/g;
  let m;
  while ((m = re.exec(t))) {
    const digits = m[0].replace(/\D/g, '');
    if (digits.length >= 7 && digits.length <= 15) return normalizePhone(m[0]).replace(/\s+/g, ' ').slice(0, 25);
  }
  return '';
}

export function findName(text = '') {
  const t = String(text);
  const m = t.match(/(?:my name is|i am|i'm|this is|name[:\s]+)\s+([A-Za-z][A-Za-z .'-]{1,40})/i) || t.match(/(?:اسمي|انا|أنا|معك)\s+([؀-ۿA-Za-z ]{2,30})/);
  return m ? m[1].replace(/\s+(and|my|phone|number|call|و)\b.*$/i, '').trim().slice(0, 60) : '';
}

export async function saveLead({ name, phone, message = '', locale = 'en', page = '' }) {
  const p = normalizePhone(String(phone)).slice(0, 25);
  const n = String(name || '').trim().slice(0, 80);
  if (n.length < 2 || !/^[+0-9 ()-]{6,25}$/.test(p)) return { ok: false, reason: 'invalid' };
  const key = p.replace(/\D/g, '');
  const last = seen.get(key);
  if (last && Date.now() - last < 10 * 60 * 1000) return { ok: true, duplicate: true };
  try {
    const { db } = await import('./firebase');
    if (!db) { console.error('[lead] no database configured'); return { ok: false, reason: 'no_db' }; }
    const { collection, addDoc, serverTimestamp } = await import('firebase/firestore');
    await addDoc(collection(db, 'leads'), { name: n, phone: p, message: String(message).slice(0, 600), locale: locale === 'ar' ? 'ar' : 'en', page: String(page).slice(0, 120), createdAt: serverTimestamp() });
    if (seen.size > 500) seen.clear();
    seen.set(key, Date.now());
    return { ok: true };
  } catch (e) {
    console.error('[lead] save failed:', e?.code || '', e?.message || e); // "permission-denied" = publish firestore.rules
    return { ok: false, reason: 'failed' };
  }
}
