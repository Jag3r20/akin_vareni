import { createHash, createHmac } from 'node:crypto';
import nodemailer from 'nodemailer';
import { put, list, get } from '@vercel/blob';

export const SLOZKA = 'prihlasky/';

export function idZEmailu(email) {
  return createHash('sha256').update(email.trim().toLowerCase()).digest('hex').slice(0, 24);
}

function tajemstvi() {
  const s = process.env.ODHLASENI_SECRET || process.env.ADMIN_KEY;
  if (!s) throw new Error('Chybí ODHLASENI_SECRET nebo ADMIN_KEY.');
  return s;
}

export function podpis(id) {
  return createHmac('sha256', tajemstvi()).update(id).digest('hex').slice(0, 32);
}

export function odhlasitUrl(req, id) {
  const host = process.env.VEREJNA_URL || `https://${req.headers['x-forwarded-host'] || req.headers.host}`;
  return `${host.replace(/\/$/, '')}/api/odhlasit?id=${id}&t=${podpis(id)}`;
}

export async function ulozPrihlasku(zaznam) {
  await put(`${SLOZKA}${zaznam.id}.json`, JSON.stringify(zaznam), {
    access: 'private',
    contentType: 'application/json',
    addRandomSuffix: false,
    allowOverwrite: true,
  });
}

export async function nactiJson(pathname) {
  const soubor = await get(pathname, { access: 'private' });
  if (!soubor || soubor.statusCode !== 200) return null;
  try { return JSON.parse(await new Response(soubor.stream).text()); } catch { return null; }
}

export async function vsechnyPrihlasky() {
  const out = [];
  let cursor;
  do {
    const r = await list({ prefix: SLOZKA, cursor, limit: 1000 });
    for (const b of r.blobs) {
      const z = await nactiJson(b.pathname);
      if (z) out.push(z);
    }
    cursor = r.hasMore ? r.cursor : undefined;
  } while (cursor);
  return out;
}

let transport;
export function posta() {
  if (!process.env.GMAIL_USER || !process.env.GMAIL_APP_PASSWORD) {
    throw new Error('Chybí GMAIL_USER nebo GMAIL_APP_PASSWORD.');
  }
  transport ??= nodemailer.createTransport({
    service: 'gmail',
    auth: { user: process.env.GMAIL_USER, pass: process.env.GMAIL_APP_PASSWORD.replace(/\s/g, '') },
  });
  return transport;
}

export function odesilatel() {
  return `"Akční vaření" <${process.env.GMAIL_USER}>`;
}
