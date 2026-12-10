import { put } from '@vercel/blob';
import { randomUUID } from 'node:crypto';

const LIMITS = { jmeno: 80, kontakt: 120, osob: 20, obchod: 20, nejite: 300, utrata: 40 };

function clean(value, max) {
  return String(value ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Jen POST.' });
  }

  const body = typeof req.body === 'string' ? safeParse(req.body) : (req.body || {});

  // Honeypot: skryté pole, které člověk nevyplní. Robotovi tvrdíme, že prošel.
  if (body.web) return res.status(200).json({ ok: true });

  const data = {};
  for (const [key, max] of Object.entries(LIMITS)) data[key] = clean(body[key], max);

  if (!data.jmeno || !data.kontakt) {
    return res.status(400).json({ ok: false, error: 'Vyplň jméno a e-mail nebo telefon.' });
  }
  if (body.souhlas !== true && body.souhlas !== 'on') {
    return res.status(400).json({ ok: false, error: 'Potvrď prosím souhlas se zpracováním údajů.' });
  }

  const zaznam = { ...data, cas: new Date().toISOString() };
  const nazev = `prihlasky/${zaznam.cas.replace(/[:.]/g, '-')}-${randomUUID().slice(0, 8)}.json`;

  try {
    await put(nazev, JSON.stringify(zaznam), {
      access: 'private',
      contentType: 'application/json',
      addRandomSuffix: false,
    });
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error('Uložení přihlášky selhalo:', err);
    return res.status(500).json({ ok: false, error: 'Nepodařilo se uložit. Zkus to prosím znovu.' });
  }
}

function safeParse(text) {
  try { return JSON.parse(text); } catch { return {}; }
}
