# Akční vaření – landing page na validaci

Statická stránka + serverless funkce na Vercelu. Přihlášky se ukládají do Vercel Blob (soukromé úložiště), e-maily odcházejí přes Gmail. Běží na `akcnivareni.vercel.app`.

## Jak to funguje

1. Člověk vyplní formulář → `/api/prihlaska` uloží přihlášku a **hned mu pošle nejnovější plán** ze složky `plany/`.
2. Na webu vyskočí okno, že jde o testovací provoz.
3. **Každý pátek v 7:00** spustí Vercel Cron `/api/rozeslat` a ten pošle nejnovější plán všem přihlášeným, kteří ho ještě nedostali. Pravidelné rozesílání začíná **8. 1. 2027** (proměnná `ROZESILANI_OD`), do té doby cron nic neposílá.
4. Každý e-mail má odkaz na odhlášení (`/api/odhlasit`).
5. Export všech přihlášek do CSV: `/api/export?key=ADMIN_KEY`.

## Nastavení (jednorázově)

1. **Gmail:** založ účet (třeba `akcnivareni@gmail.com`), zapni dvoufázové ověření a vytvoř **heslo pro aplikace** (Účet Google → Zabezpečení → Hesla aplikací).
2. **Vercel → Settings → Environment Variables:**
   - `GMAIL_USER` = celá adresa Gmailu
   - `GMAIL_APP_PASSWORD` = 16znakové heslo pro aplikace
   - `CRON_SECRET` = dlouhý náhodný řetězec (Vercel ho posílá cronu, nikdo jiný rozesílání nespustí)
   - `ADMIN_KEY` = už máš
   - volitelně `ROZESILANI_OD` = datum prvního pravidelného rozeslání (výchozí `2027-01-08`)
3. **Redeploy.**
4. **Test:** přihlas se na webu vlastním e-mailem. Měl by ti hned přijít plán.
   Ruční test pátečního rozesílání jen pro tebe: `/api/rozeslat?key=ADMIN_KEY&test=tvuj@email.cz`

## Každý týden (čtvrtek)

Přidej do složky `plany/` nový soubor `RRRR-MM-DD.json` (datum = pondělí týdne, od kdy plán platí), zkopíruj strukturu z předchozího a přepiš jídla a nákupní seznam. Commitni a pushni. Celkovou cenu i „z toho v akci“ systém spočítá sám.

- Platí vždy **nejnovější soubor, jehož datum už nastalo**. Plán s budoucím datem se nepošle dřív.
- Kdo už daný plán dostal (i v uvítacím e-mailu), druhý stejný nedostane.
- **Pozor:** dokud nepřidáš nový plán, noví lidé dostávají ten poslední, i když mu prošly akce.

## Limity

- Gmail pošle zhruba 500 e-mailů denně. Na pilot s desítkami lidí víc než dost.
- Hobby plán Vercelu je jen na nekomerční použití. Jakmile začneš vybírat peníze, přejdi na Pro.
