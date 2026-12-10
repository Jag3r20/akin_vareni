import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

const SLOZKA = path.join(process.cwd(), 'plany');

// Nejnovější plán, který už platí (platnost_od <= dnes).
export function nejnovejsiPlan(dnes = new Date()) {
  const den = dnes.toISOString().slice(0, 10);
  const soubory = readdirSync(SLOZKA)
    .filter((f) => /^\d{4}-\d{2}-\d{2}\.json$/.test(f) && f.slice(0, 10) <= den)
    .sort();
  if (!soubory.length) return null;
  const soubor = soubory[soubory.length - 1];
  const plan = JSON.parse(readFileSync(path.join(SLOZKA, soubor), 'utf8'));
  plan.id = soubor.slice(0, 10);
  return plan;
}

const kc = (n) => n.toLocaleString('cs-CZ', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' Kč';
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function soucty(plan) {
  const vse = plan.seznam.flatMap((k) => k.polozky);
  const celkem = vse.reduce((s, p) => s + p.cena, 0);
  const akce = vse.filter((p) => p.akce).reduce((s, p) => s + p.cena, 0);
  return { celkem, akce };
}

export function predmet(plan, uvitaci) {
  return uvitaci
    ? `Tvůj první plán: ${plan.nazev} (${plan.obchod})`
    : `Plán na ${plan.nazev.replace(/^Týden /, '')} · ${plan.obchod}`;
}

export function vykresliEmail(plan, { odhlasitUrl, uvitaci }) {
  const { celkem, akce } = soucty(plan);
  const uvod = uvitaci
    ? `<p style="margin:0 0 12px">Ahoj, díky za přihlášku! Akční vaření je zatím <b>testovací provoz</b>. Tady je ukázkový plán na aktuální týden, ať vidíš, co budeš dostávat.</p>
       <p style="margin:0 0 20px">Pravidelně ti plán přijde <b>každý pátek od 8. 1. 2027</b>. Když ti cokoli nebude sedět, prostě odpověz na tenhle e-mail.</p>`
    : `<p style="margin:0 0 20px">Ahoj, tady je plán na tento týden. Hodně štěstí v kuchyni!</p>`;

  const jidla = plan.jidla.map((j) => `
    <tr><td style="padding:12px 0;border-bottom:1px solid #E5DFD3;vertical-align:top;width:44px;font-weight:800;color:#D62828">${esc(j.den)}</td>
    <td style="padding:12px 0;border-bottom:1px solid #E5DFD3"><b style="font-size:16px">${esc(j.nazev)}</b><br><span style="color:#4A4440;font-size:14px;line-height:1.5">${esc(j.postup)}</span></td></tr>`).join('');

  const seznam = plan.seznam.map((k) => `
    <tr><td colspan="2" style="padding:16px 0 6px;font-size:12px;font-weight:800;letter-spacing:.08em;color:#6B6560;text-transform:uppercase">${esc(k.kategorie)}</td></tr>
    ${k.polozky.map((p) => `<tr><td style="padding:5px 0;font-size:15px">${p.akce ? '<span style="background:#D62828;color:#fff;font-size:10px;font-weight:800;padding:2px 5px;border-radius:3px;margin-right:6px">AKCE</span>' : ''}${esc(p.nazev)}</td><td style="padding:5px 0;font-size:15px;text-align:right;white-space:nowrap">${kc(p.cena)}</td></tr>`).join('')}`).join('');

  return `<!doctype html><html lang="cs"><body style="margin:0;background:#F3EFE6;font-family:Arial,Helvetica,sans-serif;color:#1D1D1B">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F3EFE6"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;background:#ffffff;border:3px solid #1D1D1B;border-radius:8px">
<tr><td style="background:#FFD60A;padding:18px 24px;border-radius:5px 5px 0 0">
  <div style="font-size:22px;font-weight:900;text-transform:uppercase">Akční vaření<span style="color:#D62828">.</span></div>
  <div style="font-size:15px;font-weight:700;margin-top:4px">${esc(plan.nazev)} · ${esc(plan.obchod)} · ${plan.osob} osoby</div>
</td></tr>
<tr><td style="padding:24px;font-size:16px;line-height:1.5">
  ${uvod}
  <h2 style="margin:0 0 4px;font-size:20px">Večeře na týden</h2>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${jidla}</table>
  <h2 style="margin:28px 0 0;font-size:20px">Nákupní seznam</h2>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${seznam}
    <tr><td style="padding:16px 0 0;border-top:2px solid #1D1D1B;font-weight:800;font-size:17px">Celkem</td><td style="padding:16px 0 0;border-top:2px solid #1D1D1B;font-weight:800;font-size:17px;text-align:right">${kc(celkem)}</td></tr>
    <tr><td colspan="2" style="padding:4px 0 0;font-size:13px;color:#6B6560">Z toho v akci ${kc(akce)}. Doma potřebuješ: ${esc(plan.doma)}. ${esc(plan.poznamka || '')}</td></tr>
  </table>
</td></tr>
<tr><td style="background:#2A211C;color:#CFC6B8;padding:16px 24px;font-size:12px;line-height:1.5;border-radius:0 0 5px 5px">
  Akční vaření je testovací pilotní projekt. Ceny se mohou v obchodě lišit.<br>
  Nechceš už plány dostávat? <a href="${esc(odhlasitUrl)}" style="color:#FFD60A">Odhlásit se</a>
</td></tr></table></td></tr></table></body></html>`;
}

export function vykresliText(plan, { odhlasitUrl }) {
  const { celkem } = soucty(plan);
  const j = plan.jidla.map((x) => `${x.den} – ${x.nazev}\n${x.postup}`).join('\n\n');
  const s = plan.seznam.map((k) => `${k.kategorie}:\n` + k.polozky.map((p) => `- ${p.nazev}: ${kc(p.cena)}${p.akce ? ' (AKCE)' : ''}`).join('\n')).join('\n\n');
  return `AKČNÍ VAŘENÍ – ${plan.nazev} · ${plan.obchod}\n\n${j}\n\nNÁKUPNÍ SEZNAM\n\n${s}\n\nCelkem: ${kc(celkem)}\n\nOdhlášení: ${odhlasitUrl}`;
}
