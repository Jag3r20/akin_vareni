import { list, get } from '@vercel/blob';

const SLOUPCE = ['cas', 'jmeno', 'kontakt', 'osob', 'obchod', 'nejite', 'utrata'];

export default async function handler(req, res) {
  const klic = process.env.ADMIN_KEY;
  if (!klic || req.query.key !== klic) {
    return res.status(401).send('Neplatný klíč.');
  }

  const zaznamy = [];
  let cursor;
  do {
    const vysledek = await list({ prefix: 'prihlasky/', cursor, limit: 1000 });
    for (const blob of vysledek.blobs) {
      const soubor = await get(blob.pathname, { access: 'private' });
      if (soubor && soubor.statusCode === 200) {
        try { zaznamy.push(JSON.parse(await new Response(soubor.stream).text())); } catch {}
      }
    }
    cursor = vysledek.hasMore ? vysledek.cursor : undefined;
  } while (cursor);

  zaznamy.sort((a, b) => String(a.cas).localeCompare(String(b.cas)));

  const bunka = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const radky = [SLOUPCE.join(';'), ...zaznamy.map((z) => SLOUPCE.map((s) => bunka(z[s])).join(';'))];

  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="prihlasky.csv"');
  res.setHeader('Cache-Control', 'no-store');
  // BOM, aby Excel správně zobrazil češtinu; středník kvůli českému Excelu.
  return res.status(200).send('﻿' + radky.join('\r\n'));
}
