# Akční vaření – landing page na validaci

Statická stránka + 2 serverless funkce na Vercelu. Přihlášky se ukládají do Vercel Blob (soukromé úložiště). Bez domény, běží na `nazev-projektu.vercel.app`.

## Co je uvnitř

- `index.html` – celá stránka (HTML + CSS + JS v jednom souboru)
- `api/prihlaska.js` – přijme formulář a uloží přihlášku jako JSON do Blobu
- `api/export.js` – stáhne všechny přihlášky jako CSV pro Excel (chráněné klíčem)
- `package.json` – jediná závislost `@vercel/blob`

## Nasazení (cca 10 minut)

1. **Účet:** zaregistruj se na vercel.com (plán Hobby, zdarma).
2. **Projekt:** nahraj složku do nového GitHub repa a na Vercelu dej *Add New → Project → Import*. Framework nech „Other“ a nic nenastavuj.
   Bez GitHubu: ve složce spusť `npx vercel` a pak `npx vercel --prod`.
3. **Úložiště:** v projektu otevři *Storage → Create → Blob*, zvol **Private** a připoj ho k projektu. Proměnná `BLOB_READ_WRITE_TOKEN` se nastaví sama.
4. **Klíč pro export:** *Settings → Environment Variables* → přidej `ADMIN_KEY` = dlouhý náhodný řetězec (např. z generátoru hesel).
5. **Redeploy:** *Deployments → … → Redeploy*, aby se načetly nové proměnné.
6. **Test:** vyplň formulář na stránce sám a pak otevři
   `https://nazev-projektu.vercel.app/api/export?key=TVUJ_ADMIN_KEY`
   Stáhne se `prihlasky.csv` (středníky + UTF-8, otevře se rovnou v českém Excelu).

## Před spuštěním

- V `index.html` nahraď obě `[CENA]` (cena týdne v ukázce a cena předplatného ve FAQ).
- Pokud nechceš Lidl jako výchozí obchod, uprav text v hero sekci.

## Poznámky

- Formulář má skryté pole proti robotům a omezenou délku všech polí.
- Každá přihláška = 1 operace v Blobu, export = 1 operace + 1 čtení na přihlášku. Na desítky přihlášek jsi hluboko v limitech zdarma.
