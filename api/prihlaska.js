import { idZEmailu, ulozPrihlasku, nactiJson, SLOZKA, posta, odesilatel, odhlasitUrl } from '../lib/spolecne.js';
import { nejnovejsiPlan, vykresliEmail, vykresliText, predmet } from '../lib/plan.js';

const LIMITY = { jmeno: 80, email: 120, telefon: 30, osob: 20, obchod: 20, nejite: 300, utrata: 40 };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const cisti = (v, max) => String(v ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, max);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Jen POST.' });
  }

  const body = typeof req.body === 'string' ? bezpecneJson(req.body) : (req.body || {});

  // Honeypot: skryté pole, které člověk nevyplní. Robotovi tvrdíme, že prošel.
  if (body.web) return res.status(200).json({ ok: true, emailOdeslan: true });

  const data = {};
  for (const [k, max] of Object.entries(LIMITY)) data[k] = cisti(body[k], max);
  data.email = data.email.toLowerCase();

  if (!data.jmeno) return res.status(400).json({ ok: false, error: 'Vyplň prosím jméno.' });
  if (!EMAIL.test(data.email)) return res.status(400).json({ ok: false, error: 'Zkontroluj prosím e-mail.' });
  if (body.souhlas !== true && body.souhlas !== 'on') {
    return res.status(400).json({ ok: false, error: 'Potvrď prosím souhlas se zpracováním údajů.' });
  }

  const id = idZEmailu(data.email);
  const puvodni = await nactiJson(`${SLOZKA}${id}.json`).catch(() => null);
  const ted = new Date().toISOString();
  const zaznam = {
    ...data,
    id,
    cas: puvodni?.cas || ted,
    upraveno: ted,
    odhlaseno: false,
    odeslane_plany: puvodni?.odeslane_plany || [],
  };

  try {
    await ulozPrihlasku(zaznam);
  } catch (err) {
    console.error('Uložení přihlášky selhalo:', err);
    return res.status(500).json({ ok: false, error: 'Nepodařilo se uložit. Zkus to prosím znovu.' });
  }

  // Uvítací e-mail s aktuálním plánem. Když selže, přihláška zůstává platná.
  let emailOdeslan = false;
  try {
    const plan = nejnovejsiPlan();
    if (plan) {
      const url = odhlasitUrl(req, id);
      await posta().sendMail({
        from: odesilatel(),
        to: data.email,
        subject: predmet(plan, true),
        html: vykresliEmail(plan, { jmeno: data.jmeno, odhlasitUrl: url, uvitaci: true }),
        text: vykresliText(plan, { odhlasitUrl: url }),
        headers: { 'List-Unsubscribe': `<${url}>` },
      });
      emailOdeslan = true;
      if (!zaznam.odeslane_plany.includes(plan.id)) {
        await ulozPrihlasku({ ...zaznam, odeslane_plany: [...zaznam.odeslane_plany, plan.id] }).catch((e) => console.error(e));
      }
    }
  } catch (err) {
    console.error('Uvítací e-mail se nepodařilo odeslat:', err);
  }

  return res.status(200).json({ ok: true, emailOdeslan });
}

function bezpecneJson(text) {
  try { return JSON.parse(text); } catch { return {}; }
}
