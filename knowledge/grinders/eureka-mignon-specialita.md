# Eureka Mignon Specialità

```json
{
  "schemaVersion": 1,
  "id": "eureka-mignon-specialita",
  "name": "Eureka Mignon Specialità",
  "category": "grinders",
  "updatedAt": "2026-12-19",
  "variants": [],
  "sources": [
    {
      "id": "manufacturer-reference",
      "url": "https://www.eureka.co.it/en/products/eureka%2Bhome/grinders/home%2Bgrinders/20/",
      "type": "manufacturer",
      "accessedAt": "2026-11-21"
    },
    {"id": "mignon-handbook", "url": "https://www.eureka.co.it/public/files/catalogo/20/Mignon%20-%20User%20Manual.pdf", "type": "manufacturer", "accessedAt": "2026-11-26"},
    {"id": "coffeetime-3710", "url": "https://coffeetime.freeflarum.com/api/discussions/3710", "type": "owner-report", "accessedAt": "2026-12-14"},
    {"id": "specialita-silent-range-page", "url": "https://www.eureka.co.it/en/products/eureka%2B1920/prosumer%2Bgrinders/silent%2Brange/20/", "type": "manufacturer", "accessedAt": "2026-11-26"}
  ],
  "claims": [
    {
      "id": "brew-methods",
      "statement": "Eureka describes the grinder as all-purpose and lists performance for espresso and brewed coffee.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-reference",
          "locator": "Technical specifications — Burrs — Recommended use and Performance — Productivity"
        }
      ]
    },
    {
      "id": "grind-adjustment",
      "statement": "Eureka specifies stepless micrometric grind adjustment.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-reference",
          "locator": "Stepless Micrometric Regulation System"
        }
      ]
    },
    {
      "id": "dosing-controls",
      "statement": "Eureka lists a touchscreen with two programmable doses and a continuous mode.",
      "status": "supported",
      "verifiedAt": "2026-11-21",
      "evidence": [
        {
          "sourceId": "manufacturer-reference",
          "locator": "Technical specifications — Display"
        }
      ]
    },
    {
      "id": "cleaning-affects-precision",
      "statement": "The Mignon handbook says 'a neglected Grinder can have a negative impact on the coffee dispensing and on the precision of the dose and the grind'.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "mignon-handbook", "locator": "p. 37, '6.1 Cleaning' (English section)"}]
    },
    {
      "id": "gradual-adjustment",
      "statement": "The handbook says to turn the adjustment knob clockwise for finer and counter-clockwise for coarser, adjusting gradually and grinding a little coffee every 1 to 2 notches.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "mignon-handbook", "locator": "p. 36, '5.5 Grinding setting (Fig. A)'"}]
    },
    {
      "id": "burr-check-interval",
      "statement": "The handbook says to check, and possibly replace, the burrs (called 'Blades') every 250 kg of coffee.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "mignon-handbook", "locator": "p. 37, '6.4 Maintenance'"}]
    },
    {
      "id": "no-user-calibration-procedure",
      "statement": "The English section of the Mignon handbook gives no zero-point or burr calibration procedure. It says maintenance must be performed by trained technicians authorised by the producer, and its troubleshooting section reads only 'Contact specialist personnel.'",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "mignon-handbook", "locator": "pp. 36-38, sections 5.5, 6 (ATTENTION boxes) and '7 Troubleshooting'"}]
    },
    {
      "id": "owner-variation-after-alignment",
      "statement": "One UK owner single-dosing on a Eureka Specialità Silenzio (about two lattes a day) reported that they 'still sometimes get noticeable variation between back-to-back coffees' after a deep clean, aligned burrs, a tilted base and bellows. They were considering a Niche Zero. The thread did not show whether switching fixed it.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "coffeetime-3710", "locator": "Opening post (Clodius, 2026-04-04)"}]
    },
    {
      "id": "height",
      "statement": "Eureka gives the Mignon Specialità's dimensions as 120 mm wide, 140 mm deep and 350 mm high (about 13.8 in), with its standard bean hopper.",
      "status": "supported",
      "verifiedAt": "2026-11-26",
      "evidence": [{"sourceId": "specialita-silent-range-page", "locator": "Technical specifications — DIMENSIONS"}],
      "note": "From the catalog copy (retrieved 2026-11-26); the catalog notes the model-specific spec sheet agrees. The page does not say how height is measured."
    }
  ]
}
```
