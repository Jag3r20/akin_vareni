import { timingSafeEqual } from 'node:crypto';
import { podpis, nactiJson, ulozPrihlasku, SLOZKA } from '../lib/spolecne.js';

const stranka = (nadpis, text) => `<!doctype html><html lang="cs"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${nadpis}</title></head>
<body style="margin:0;background:#F3EFE6;font-family:Arial,sans-serif;color:#1D1D1B;display:flex;min-height:100vh;align-items:center;justify-content:center;padding:24px;box-sizing:border-box">
<div style="max-width:440px;background:#fff;border:3px solid #1D1D1B;border-radius:8px;box-shadow:6px 6px 0 #1D1D1B;padding:28px">
<div style="font-weight:900;text-transform:uppercase;font-size:20px;margin-bottom:12px">Akční vaření<span style="color:#D62828">.</span></div>
<h1 style="margin:0 0 8px;font-size:24px">${nadpis}</h1><p style="margin:0;line-height:1.5">${text}</p></div></body></html>`;

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  const id = String(req.query.id || '');
  const t = String(req.query.t || '');

  let platny = false;
  try {
    const ocekavany = Buffer.from(podpis(id));
    const zadany = Buffer.from(t);
    platny = /^[a-f0-9]{24}$/.test(id) && zadany.length === ocekavany.length && timingSafeEqual(zadany, ocekavany);
  } catch {}
  if (!platny) return res.status(400).send(stranka('Neplatný odkaz', 'Odkaz pro odhlášení je neplatný. Napiš nám prosím odpovědí na kterýkoli e-mail.'));

  const zaznam = await nactiJson(`${SLOZKA}${id}.json`).catch(() => null);
  if (zaznam && !zaznam.odhlaseno) {
    await ulozPrihlasku({ ...zaznam, odhlaseno: true, odhlaseno_cas: new Date().toISOString() });
  }
  return res.status(200).send(stranka('Odhlášeno', 'Už ti nebudeme posílat žádné plány. Díky, že jsi to zkusil(a)!'));
}
