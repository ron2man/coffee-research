# Writer guidance: YourCoffeeSetup

## Manufacturer documents

- The same machines are sold as Breville in some markets and Sage in others. Never write "the Sage guide", "the Breville manual" or "the US booklet" in the body. Write "the manufacturer's quick guide", "the manual", or describe the edition by what the reader can see: "the manual for machines with the CLEAN ME light", "editions whose panel shows…". Name the specific regional documents only in the "How this guide was put together" section. Outside that section, call the document "the manual" (or "the quick guide" when it is the short one), never "the booklet": readers know and search for "manual", and Google can quote any sentence of the body under our title. Card statements and research notes say "booklet"; translate it when you write.
- When editions really differ, scope the difference to the panel, light, part or model number (`{{model:<product-id>}}`), never to a country. If a temperature unit (°F or °C) or a setting range appears in only one edition, describe what the reader will see on their own display rather than naming the country.
- Write "{{brand:<product-id>}} support", never "Breville or Sage support".
- The same goes for repairs and warranty: write "the manufacturer's authorised service agents" or "a {{brand:<product-id>}} service agent", never "Breville's authorized servicers", even inside a paraphrase of a warranty page.
- Other makers' names are brand mentions too: "according to Lelit" or "Profitec defines its heat-up" must be `{{brand:<product-id>}}` or "the manufacturer".

## Source links

- Coffee Time forum threads are read through the forum's JSON API (`https://coffeetime.freeflarum.com/api/discussions/<id>`) because the thread pages show no date, and cards and research may record that API URL. In the sources section, always cite the human thread page instead: `https://coffeetime.freeflarum.com/d/<id>`, with the same discussion number. A reader who opens an `/api/` link sees raw JSON.

## Product names

- Use tokens for every product, including ones mentioned in passing or as a comparison, such as the Barista Express Impress or the Smart Grinder Pro: `{{product:<product-id>}}`. If a product you want to mention has no card yet, describe it generically ("the manufacturer's standalone grinder") or leave it out, and note the missing card in `reason`.
- After the first mention, write `{{short:<product-id>}}` ("Bambino Plus", "Oracle Jet", the same in every market) or "it", not the full Breville/Sage name again. Keep the full `{{product:…}}` in the title and the first sentence that names it. The description is what a searcher reads under our title, so the brand appears in it once at most: with two products, write `{{product:<first-id>}}` or `{{short:<first-id>}}` and then `{{short:<second-id>}}` ("Breville Barista Express or Barista Pro…", not "Breville Barista Express or Breville Barista Pro…"), or name the category. Write a panel label in the description the way a reader searches for it ("the clean light", "the descale alert"), not in the display's capitals.
- `{{short:}}` drops only a brand that differs by market. Where the brand is the same everywhere it stays: both `{{product:delonghi-dedica}}` and `{{short:delonghi-dedica}}` fill in as "De'Longhi Dedica DeLuxe" (23 characters). Count titles with the full filled-in name: a 60-character seoTitle leaves 37 characters around that token.
- Bare nicknames are product mentions too. "The Pro", "the Jet", "the Express", "the Impress", "the Dual Boiler", "the Victoria", "the Bianca", "the Move", "a Mignon", "the Philos", "the DF54" or "Niche" must be written `{{short:<product-id>}}` (after a first `{{product:<product-id>}}`). These slip in most often in comparisons and in the reasoning sentences after the first mention ("pick the Pro only if…", "For the Impress I won't…"); search for them before returning.
- A card with only one market's variant (for example `delonghi-dedica`, GB only) is still named with its token. Scope it to the edition once, as the shared prompt says ("the manufacturer's support page for one edition of {{product:delonghi-dedica}}…" as a scope line, not in every sentence), never "a popular slim entry machine".
- Sibling models need their own card token. Never write "{{product:barista-express}} Impress". Without an Impress card, say "the manufacturer's assisted-tamp model" or leave it out, and state none of its features without a claim.

## Machine-class statements

- Boiler-type generalisations need a claim like any other fact. "Only a dual boiler brews and steams at the same time" is wrong: heat-exchanger machines do too. Name the machines your claims cover instead.
- Heat-up and recovery times come from single reviews or measurements of one machine, and manufacturers often dispute them. Give each figure for its own machine, with the other side's number when there is one, never as a rule for every dual boiler or every thermocoil machine. In the opening or a decision branch, don't write "a boiler machine means waiting about a quarter of an hour": give the range the sources give ("from about 10 minutes by one reviewer's account to 15–17 in one manual and one measured test") or name the machine. Keep steam-ready and espresso-ready figures apart.

## Units

- The US is the first market, so every measurement in a step or decision the reader acts on gives both units, metric first: temperature ("93 °C (199 °F)"), volume ("30 ml (1 fl oz)"), length and dimensions ("19.4 cm (7.6 in)", "390 mm (15.4 in)"), weight other than coffee ("10 kg (22 lb)"). Grams for coffee dose and yield stay in grams only, and pressure stays in bar. This holds even when the manual or the card gives one unit only: convert it yourself and round to the precision of the source.
- Write "gallons", never "US gallons", even when the card or a filter's spec sheet says "US gallons": the market name fails the scheduler's check. Metric first: "about 4,160 litres (1,100 gallons)".
- The post judge blocks a post on a single missing unit. Before returning, search the body for °C, °F, ml, cm, mm, kg, in, oz and lb, and add the missing half.

## What the steps need

Accessory cards for steps that ask the reader to use something: `breville-machine-descaler` (descaling), `breville-cleaning-tablets` (the cleaning or back-flush cycle), `wacaco-exagram` (a dose or yield in grams), `breville-naked-portafilter` (a bottomless portafilter). The Bambino and Barista Express/Pro come with descaling powder in the box, and the Barista Express/Pro with cleaning tablets too, so offer these as the refill for when the supply from the box runs out.

## Buying caveats

- Don't give advice on plugs (UK/EU), voltage, warranty or importing for a given market ("buy from a UK retailer"). The offers box handles retailers per market.
- Warranty and returns differ by market: manufacturer first in some, retailer first under consumer law in others. Claims with a market suffix (such as `-us`, `-sage`, `-gb`) cover only that market. Unless the cards hold a claim for each market, write "contact {{brand:<product-id>}} support or the shop you bought it from, with your receipt and model number" and don't describe the claim process, shipping or costs.
