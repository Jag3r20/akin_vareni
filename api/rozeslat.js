import { vsechnyPrihlasky, ulozPrihlasku, posta, odesilatel, odhlasitUrl } from '../lib/spolecne.js';
import { nejnovejsiPlan, vykresliEmail, vykresliText, predmet } from '../lib/plan.js';

// Spouští Vercel Cron každý pátek v 6:00 UTC (7:00 v zimě v Praze).
// Ručně: /api/rozeslat?key=ADMIN_KEY (volitelně &test=tvuj@email.cz pošle jen tobě).
export default async function handler(req, res) {
  const cron = process.env.CRON_SECRET && req.headers.authorization === `Bearer ${process.env.CRON_SECRET}`;
  const admin = process.env.ADMIN_KEY && req.query.key === process.env.ADMIN_KEY;
  if (!cron && !admin) return res.status(401).json({ ok: false, error: 'Neautorizováno.' });

  const od = process.env.ROZESILANI_OD || '2027-01-08';
  const dnes = new Date().toISOString().slice(0, 10);
  const test = admin && req.query.test ? String(req.query.test).toLowerCase() : null;
  if (!test && dnes < od) {
    return res.status(200).json({ ok: true, preskoceno: `Pravidelné rozesílání začíná ${od}.` });
  }

  const plan = nejnovejsiPlan();
  if (!plan) return res.status(200).json({ ok: true, preskoceno: 'Žádný platný plán ve složce plany/.' });

  const lide = (await vsechnyPrihlasky()).filter((z) => !z.odhlaseno && z.email && (!test || z.email === test));
  const vysledek = { plan: plan.id, odeslano: 0, uz_meli: 0, chyby: [] };
  const start = Date.now();

  for (const z of lide) {
    if (Date.now() - start > 50000) { vysledek.nedokonceno = true; break; }
    const seznam = z.odeslane_plany || [];
    if (!test && seznam.includes(plan.id)) { vysledek.uz_meli++; continue; }
    try {
      const url = odhlasitUrl(req, z.id);
      await posta().sendMail({
        from: odesilatel(),
        to: z.email,
        subject: predmet(plan, false),
        html: vykresliEmail(plan, { jmeno: z.jmeno, odhlasitUrl: url, uvitaci: false }),
        text: vykresliText(plan, { odhlasitUrl: url }),
        headers: { 'List-Unsubscribe': `<${url}>` },
      });
      if (!test) await ulozPrihlasku({ ...z, odeslane_plany: [...seznam, plan.id] });
      vysledek.odeslano++;
    } catch (err) {
      console.error('Odeslání selhalo pro', z.id, err);
      vysledek.chyby.push(z.id);
    }
  }

  return res.status(200).json({ ok: true, ...vysledek });
}
