import { vsechnyPrihlasky } from '../lib/spolecne.js';

const SLOUPCE = ['cas', 'jmeno', 'email', 'telefon', 'osob', 'obchod', 'nejite', 'utrata', 'odhlaseno', 'odeslane_plany', 'kontakt'];

export default async function handler(req, res) {
  const klic = process.env.ADMIN_KEY;
  if (!klic || req.query.key !== klic) {
    return res.status(401).send('Neplatný klíč.');
  }

  const zaznamy = await vsechnyPrihlasky();
  zaznamy.sort((a, b) => String(a.cas).localeCompare(String(b.cas)));

  const bunka = (v) => `"${String(Array.isArray(v) ? v.join(', ') : (v ?? '')).replace(/"/g, '""')}"`;
  const radky = [SLOUPCE.join(';'), ...zaznamy.map((z) => SLOUPCE.map((s) => bunka(z[s])).join(';'))];

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="prihlasky.csv"');
  res.setHeader('Cache-Control', 'no-store');
  // BOM, aby Excel správně zobrazil češtinu; středník kvůli českému Excelu.
  return res.status(200).send('﻿' + radky.join('\r\n'));
}
