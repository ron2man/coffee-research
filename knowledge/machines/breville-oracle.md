# Oracle (original, Breville / Sage)

The original dual-boiler Oracle (BES980), now discontinued. Researched for the ageing-Oracle repair-or-replace decision. Also holds the brand-wide Breville US warranty / Sage UK guarantee and consumer-law claims (added 2026-12-10 for the warranty-repair-same-fault decision; they apply to all Breville/Sage machines, see each claim's wording).

```json
{
  "schemaVersion": 1,
  "id": "breville-oracle",
  "name": "Oracle",
  "category": "machines",
  "updatedAt": "2026-12-10",
  "variants": [
    {"id": "bes980-us", "markets": ["US"], "name": "Breville Oracle", "brand": "Breville"},
    {"id": "ses980-gb", "markets": ["GB"], "name": "Sage Oracle", "brand": "Sage"}
  ],
  "sources": [
    {"id": "breville-us-bes980", "url": "https://www.breville.com/en-us/product/bes980", "type": "manufacturer", "accessedAt": "2026-11-26"},
    {"id": "sage-gb-bes980", "url": "https://www.sageappliances.com/en-gb/product/bes980", "type": "manufacturer", "accessedAt": "2026-11-26"},
    {"id": "sage-gb-manual-a25", "url": "https://assets.sageappliances.com/BES980/Documents/SES980_UK_UG2_A25_LR.pdf", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "breville-us-manual-aa26", "url": "https://assets.breville.com/BES980/BES980_USCM_IB_AA26_LR.pdf", "type": "manufacturer", "accessedAt": "2026-12-05"},
    {"id": "sage-gb-guarantee", "url": "https://www.sageappliances.com/en-gb/support/guarantee", "type": "manufacturer", "accessedAt": "2026-12-10"},
    {"id": "breville-us-warranty", "url": "https://www.breville.com/en-us/support/warranty", "type": "manufacturer", "accessedAt": "2026-12-10"},
    {"id": "singletrack-oracle-steam", "url": "https://singletrackworld.com/forum/off-topic/sage-oracle-steam-wand-problem/", "type": "owner-report", "accessedAt": "2026-12-05"},
    {"id": "uk-cra-2015-s24", "url": "https://www.legislation.gov.uk/ukpga/2015/15/section/24", "type": "merchant", "accessedAt": "2026-12-10"},
    {"id": "which-cra-2015", "url": "https://www.which.co.uk/consumer-rights/regulation/consumer-rights-act-aKJYx8n5KiSl", "type": "merchant", "accessedAt": "2026-12-10"},
    {"id": "which-faulty-product", "url": "https://www.which.co.uk/consumer-rights/advice/how-to-get-a-faulty-product-replaced-or-repaired", "type": "merchant", "accessedAt": "2026-12-10"},
    {"id": "ftc-warranty-guide", "url": "https://www.ftc.gov/business-guidance/resources/businesspersons-guide-federal-warranty-law", "type": "merchant", "accessedAt": "2026-12-10"}
  ],
  "claims": [
    {
      "id": "discontinued-us-gb",
      "statement": "Breville's US page and Sage's UK page for the original Oracle (BES980) mark the model as discontinued.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-us-bes980", "locator": "'This model has been discontinued' notice (manufacturer catalog copy of the page, retrieved 2026-11-26)"},
        {"sourceId": "sage-gb-bes980", "locator": "Discontinued model notice (manufacturer catalog copy of the page, retrieved 2026-11-26)"}
      ]
    },
    {
      "id": "overheat-message-is-grinder",
      "statement": "On the original Oracle, the 'Overheat Please Wait' alert 'Indicates if the grinder is used excessively and needs time to cool'. The US manual adds that auto grind, dose and tamp can't be used meanwhile and 3 beeps sound if you try.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-a25", "locator": "p. 18, Alerts: 'Overheat Please Wait'"},
        {"sourceId": "breville-us-manual-aa26", "locator": "p. 27, Alerts: 'Overheat Please Wait'"}
      ],
      "note": "This alert is about the grinder, not the machine overheating or tripping the power."
    },
    {
      "id": "err-contact-service",
      "statement": "For an 'ERR' error message on the LCD, the original Oracle manual says a major fault has occurred and the machine cannot operate, and the only action is to contact Sage Customer Service Centre (US: Breville Consumer Support).",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-a25", "locator": "p. 25, Troubleshooting: 'ERR error message on LCD'"},
        {"sourceId": "breville-us-manual-aa26", "locator": "p. 41, Troubleshooting: 'ERR error message' ('A fault has occured')"}
      ]
    },
    {
      "id": "on-but-ceases-or-steam-from-group",
      "statement": "For 'The machine is On but ceases to operate' and 'Steam pouring out of group head', the original Oracle manual says: 'Turn machine off. Wait for 60 minutes and turn machine back on.' If the problem persists, call customer service.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-a25", "locator": "p. 26, Troubleshooting: both rows"},
        {"sourceId": "breville-us-manual-aa26", "locator": "p. 42, Troubleshooting: both rows"}
      ]
    },
    {
      "id": "water-type-wet-steam",
      "statement": "For 'Pumps continue to operate / Steam is very wet / Hot water outlet leaks', the original Oracle manual blames highly filtered, demineralised or distilled water, recommends cold, filtered water, and says to contact customer service if the problem persists.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-a25", "locator": "p. 25, Troubleshooting: 'Pumps continue to operate / Steam is very wet / Hot water outlet leaks'"},
        {"sourceId": "breville-us-manual-aa26", "locator": "p. 41, Troubleshooting: same row"}
      ]
    },
    {
      "id": "no-row-for-tripping-or-buzz",
      "statement": "Neither the UK (A25) nor the US (AA26) original Oracle troubleshooting table has a row for tripping the power or a buzzing noise from the steam boiler at switch-on. The only noise row is the grinder: 'Motor starts but operates with a loud racket noise', caused by a foreign item, a blocked chute or moisture.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-manual-a25", "locator": "pp. 24–26, Troubleshooting table; noise row on p. 24"},
        {"sourceId": "breville-us-manual-aa26", "locator": "pp. 40–42, Troubleshooting table; noise row on p. 40"}
      ],
      "note": "An absence in the manual: these faults have no owner fix published by the manufacturer."
    },
    {
      "id": "sage-uk-guarantee",
      "variantId": "ses980-gb",
      "statement": "Sage's UK guarantee page says the guarantee 'applies for 2 years from the date of original purchase' unless stated otherwise, is 'granted only to the first end-consumer', excludes consumable parts such as seals, and is 'provided in addition to your statutory consumer rights', with remedies 'from the seller free of charge in the event of a lack of conformity'. It publishes no out-of-guarantee repair charges.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "sage-gb-guarantee", "locator": "Guarantee period, coverage, exclusions and statutory rights sections"}
      ]
    },
    {
      "id": "breville-us-out-of-warranty",
      "variantId": "bes980-us",
      "statement": "Breville's US warranty page says that after the warranty expires 'consumers may still buy replacement parts or have products repaired by one of Breville's authorized servicers', and to contact Breville for details. It lists no fees.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "breville-us-warranty", "locator": "Out-of-warranty paragraph"}
      ]
    },
    {
      "id": "owner-uk-steam-noise-8yr",
      "variantId": "ses980-gb",
      "statement": "A UK owner (easily, 16 Sept 2026) says their roughly 8-year-old original Oracle's 'steam boiler is making a nasty noise as soon as the machine is turned on'. The noise stops when the steam wand is raised. Later the espresso 'seems like there's not enough pressure to form a proper puck'. Unplugging, a filter change, a cleaning cycle and descaling didn't help, and they weighed a DIY valve swap against booking a Sage repair. One reply (somafunk) says it 'Sounds suspiciously like' a 'faulty steam/solenoid valve that was easy enough to replace'. Another (FunkyDunc) says Sage replaced a steam wand on their Oracle for 'about £225', and that they sold it on eBay and bought a La Marzocco machine and a Niche Zero grinder.",
      "status": "supported",
      "verifiedAt": "2026-12-05",
      "evidence": [
        {"sourceId": "singletrack-oracle-steam", "locator": "Posts by easily 16/09/2026 8:53pm and 17/09/2026 11:49am, 8:35pm; somafunk 16/09/2026 9:22pm; FunkyDunc 16/09/2026 9:09pm"}
      ],
      "note": "Owner reports on a general-interest forum; the valve diagnosis is a reply's guess, not confirmed by a repair."
    },
    {
      "id": "breville-us-warranty-remedies",
      "variantId": "bes980-us",
      "statement": "Breville's US Limited Product Warranty page (it covers Breville products sold in the US, not only the Oracle) says: 'Within the warranty period, Breville may, at its sole discretion,' repair the product with new or refurbished parts, replace it with a new or refurbished product, or '(iii) reimburse the consumer the amount of the original purchase price'. Repair, replacement or reimbursement is the 'SOLE AND EXCLUSIVE REMEDY UNDER THIS WARRANTY'. The page also says 'CONSUMERS MAY ALSO HAVE OTHER APPLICABLE RIGHTS WITH REGARD TO THE PRODUCT'.",
      "status": "supported",
      "verifiedAt": "2026-12-10",
      "evidence": [
        {"sourceId": "breville-us-warranty", "locator": "'Effect of the Warranty', item 1: 'Within the warranty period, Breville may, at its sole discretion,' … '(iii) reimburse the consumer the amount of the original purchase price'; limitations paragraph 'SOLE AND EXCLUSIVE REMEDY UNDER THIS WARRANTY'"}
      ],
      "note": "The choice of remedy is Breville's, not the owner's. The page gives no rule for when a repeat failure moves Breville from repair to replacement or reimbursement."
    },
    {
      "id": "breville-us-repaired-90-days",
      "variantId": "bes980-us",
      "statement": "Breville's US warranty page says: 'Repaired or replaced Products or parts thereof will be warranted by Breville for the balance of the original warranty period or ninety (90) days from the date of warranty service, whichever is longer.'",
      "status": "supported",
      "verifiedAt": "2026-12-10",
      "evidence": [
        {"sourceId": "breville-us-warranty", "locator": "Sentence beginning 'Repaired or replaced Products or parts thereof will be warranted by Breville'"}
      ]
    },
    {
      "id": "breville-us-claim-route",
      "variantId": "bes980-us",
      "statement": "Breville's US warranty page tells owners 'DO NOT RETURN PRODUCT TO THE STORE'. Instead they should have the model number, batch code or serial number and the sales receipt ready, and contact Breville Consumer Support, which may send a prepaid shipping label. The page gives a turnaround of up to 10 business days plus shipping. The warranty runs from the date of purchase, or from delivery for California residents. California residents may instead return the product to the original retailer or to another retailer that sells the same Breville product.",
      "status": "supported",
      "verifiedAt": "2026-12-10",
      "evidence": [
        {"sourceId": "breville-us-warranty", "locator": "'DO NOT RETURN PRODUCT TO THE STORE' claim-process section; California residents paragraph"}
      ]
    },
    {
      "id": "us-limited-warranty-no-lemon-right",
      "variantId": "bes980-us",
      "statement": "Under the US federal warranty law (Magnuson-Moss), the FTC's business guide says a warranty is 'full' only if, among other conditions, the consumer gets 'at the consumer's choice, either a replacement or a full refund' when, 'after a reasonable number of tries', the product can't be repaired, and the implied warranties aren't time-limited. 'If any of these statements is not true, then your warranty is \"limited.\"' Breville's US warranty is a limited warranty: it makes repair, replacement or reimbursement at Breville's discretion the sole remedy and limits implied warranties 'TO THE DURATION OF THIS WRITTEN WARRANTY'. A US owner therefore has no right under the written warranty to choose a refund or replacement after repeated failed repairs.",
      "status": "supported",
      "verifiedAt": "2026-12-10",
      "evidence": [
        {"sourceId": "ftc-warranty-guide", "locator": "'Full' vs 'limited' warranty section: the five full-warranty statements, including the refund-or-replacement after 'a reasonable number of tries' statement, and 'You do not limit the duration of implied warranties'"},
        {"sourceId": "breville-us-warranty", "locator": "Limitations paragraph: 'SOLE AND EXCLUSIVE REMEDY UNDER THIS WARRANTY' and implied warranties 'ARE LIMITED TO THE DURATION OF THIS WRITTEN WARRANTY'"}
      ],
      "note": "The FTC guide is recorded as 'merchant' only because the schema has no type for government guidance; it is not a seller. State lemon laws or implied-warranty (UCC) claims were not researched, so don't say US owners have no rights at all."
    },
    {
      "id": "sage-uk-guarantee-route-and-limits",
      "variantId": "ses980-gb",
      "statement": "Sage's UK guarantee page (it covers Sage products bought in the UK, not only the Oracle) says 'Sage will repair or replace the product or defective part at its sole discretion'. If a product is replaced, the 'original Guarantee period continues from the original purchase date and is not extended'. 'Service under the Manufacturer Guarantee is provided exclusively by Sage and is not available through retailers'. An owner who has already started a seller or retailer process should continue it, because duplicate claims aren't processed, and this doesn't affect their legal rights against the seller. Claims start with Sage Customer Support, which emails a case number and a prepaid label to eligible owners. Processing typically takes up to 15 business days plus shipping. The guarantee is 'a voluntary guarantee provided in addition to your statutory rights. Your legal rights stay the same.'",
      "status": "supported",
      "verifiedAt": "2026-12-10",
      "evidence": [
        {"sourceId": "sage-gb-guarantee", "locator": "Remedy ('at its sole discretion'), replacement period ('is not extended'), retailer paragraph ('provided exclusively by Sage and is not available through retailers'), how-to-claim and statutory-rights sections"}
      ],
      "note": "The page doesn't say whether a replacement may be refurbished."
    },
    {
      "id": "sage-uk-guarantee-refund-wording",
      "variantId": "ses980-gb",
      "statement": "Sage's manual and web page disagree on whether its UK guarantee can include a refund. The UK Oracle manual says Sage 'will repair, replace, or refund any defective product (at the sole discretion of Sage Appliances)'. The current UK guarantee page says 'Refunds are not provided under this Manufacturer Guarantee.'",
      "status": "disputed",
      "verifiedAt": "2026-12-10",
      "evidence": [
        {"sourceId": "sage-gb-manual-a25", "locator": "p. 2, Guarantee: 'will repair, replace, or refund any defective product (at the sole discretion of Sage Appliances)'"},
        {"sourceId": "sage-gb-guarantee", "locator": "'Refunds are not provided under this Manufacturer Guarantee'"}
      ],
      "note": "The same 'repair, replace, or refund' wording appears in the UK Barista Express manual (F22, p. 23). Under either version the refund is Sage's choice, never the owner's. The UK owner's refund right comes from the Consumer Rights Act against the retailer (see uk-cra-failed-repair-refund). Don't tell readers that Sage's guarantee includes refunds."
    },
    {
      "id": "uk-cra-failed-repair-refund",
      "variantId": "ses980-gb",
      "statement": "UK Consumer Rights Act 2015 (applies to any goods bought from a trader, not only the Oracle): under s.24(5)(a), a consumer may use the price reduction or the final right to reject ('one (not both)') when 'after one repair or one replacement, the goods do not conform to the contract'. Under s.24(10), 'No deduction may be made' for use if the final right to reject is used in the first 6 months. Which? explains that these rights are 'against the retailer' that sold the goods, not the manufacturer. There is a 30-day right to reject for a full refund. After 30 days the retailer gets one chance to repair or replace, and the retailer normally picks whichever is cheaper or easier. A consumer who still prefers a repair or replacement can ask the retailer for further attempts instead of a refund. After six months the buyer must prove the fault was there at the start. There is up to six years (five in Scotland) to take a claim to the small claims court.",
      "status": "supported",
      "verifiedAt": "2026-12-10",
      "evidence": [
        {"sourceId": "uk-cra-2015-s24", "locator": "s.24(5)(a) and s.24(8)–(10)"},
        {"sourceId": "which-cra-2015", "locator": "Sections on the 30-day right to reject, repair or replacement, failed repair ('you can then claim a refund or a price reduction'), burden of proof after six months, six-year limit, and 'Your rights under the Consumer Rights Act are against the retailer'"},
        {"sourceId": "which-faulty-product", "locator": "Retailer vs manufacturer guarantee section ('your statutory consumer rights are against the retailer'); failed-repair and fair-use deduction sections"}
      ],
      "note": "legislation.gov.uk and Which? are recorded as 'merchant' only because the schema has no type for statute or consumer guidance. Whether a manufacturer (Sage) guarantee repair counts as the retailer's 'one repair' under s.24(5) is not settled by these sources. When Sage itself sold the machine, Sage is also the retailer. A machine received as a gift or prize may have no buyer contract to rely on (unverified)."
    }
  ]
}
```
