# Mazzer Philos

```json
{
  "schemaVersion": 1,
  "id": "mazzer-philos",
  "name": "Mazzer Philos",
  "category": "grinders",
  "updatedAt": "2026-12-17",
  "variants": [],
  "sources": [
    {"id": "philos-manual", "url": "https://lamarzoccousa.com/documents/mazzer-philos-operating-manual/", "type": "manufacturer", "accessedAt": "2026-12-14"},
    {"id": "coffeetime-4009", "url": "https://coffeetime.freeflarum.com/api/discussions/4009", "type": "owner-report", "accessedAt": "2026-12-14"},
    {"id": "tomsguide-blind-test", "url": "https://www.tomsguide.com/home/coffee-makers/im-an-ex-barista-and-this-usd300-coffee-grinder-just-matched-a-usd1-500-grinder-in-a-blind-taste-test-im-genuinely-shocked", "type": "professional-test", "accessedAt": "2026-12-17"},
    {"id": "mazzer-philos-page", "url": "https://www.mazzer.com/en/products/philos/", "type": "manufacturer", "accessedAt": "2026-12-17"}
  ],
  "claims": [
    {
      "id": "adjustment-disk-zeroing",
      "statement": "Mazzer's manual gives a user zeroing procedure. With the grinder clean and switched off, remove the calibration block (turn it counter-clockwise) and pull off the adjustment disk. Turn the inner gear until the burrs are almost in contact. Refit the disk with its zero on the adjustment index and refit the calibration block. If the zero cannot be aligned, remove the three inner-gear screws, rotate the gear 60 degrees and refit them. Move the disk to a coarser position before grinding.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "philos-manual", "locator": "p. 5, '8.1. Adjustment disk zeroing'"}]
    },
    {
      "id": "percolation-conditions",
      "statement": "The manual says a very fast percolation means the coffee is ground too coarse and a very slow one means too fine. It adds that 'there are multiple conditions that may affect the proper percolation, such as the weight of the dose and the cleaning of the filters'.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "philos-manual", "locator": "p. 5, '6.3. Adjusting grinding'"}]
    },
    {
      "id": "espresso-range",
      "statement": "Mazzer recommends adjustment-disk settings of 10 to 40 for espresso, 50 to 80 for moka and 80 to 120 for filter.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "philos-manual", "locator": "p. 5, '6.3. Adjusting grinding'"}]
    },
    {
      "id": "alignment-clean-mating-surfaces",
      "statement": "To ensure perfect burr alignment, the manual says to thoroughly clean all mating surfaces when refitting the blade holder assembly. It recommends cleaning the grinding system weekly.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "philos-manual", "locator": "p. 5, '7.4. Grinding system cleaning'"}]
    },
    {
      "id": "adjustment-strength-gasket",
      "statement": "The manual says that, to avoid accidental and unwanted movements of the adjustment disk, the owner can set the strength of the adjustment by placing the adjustment gasket at a position from 0 (no strength) to 5 (maximum strength), increasing it gradually. The owner then re-zeroes the disk.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "philos-manual", "locator": "p. 6, '8.2. Stepped to Stepless conversion'"}]
    },
    {
      "id": "burr-contact-warning",
      "statement": "The manual warns not to put the burrs in contact while the motor is turning, as this damages them and affects grind quality. It also says to grind a few doses and discard them at first installation or after the burrs are replaced.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "philos-manual", "locator": "p. 4, '5. Warning regarding operation' and the installation bullets in '4. Installation and wiring'"}]
    },
    {
      "id": "owner-recalibration-helped",
      "statement": "One UK owner (Profitec Move 2, IMS Competition basket, 18 to 18.4 g dose, 37 g yield) reported expecting about 28 to 30 s. A move from setting 35 to 34 gave a 42 s shot, and going back to 35 gave a 15 s shot. Six days later they wrote that their last few shots had been 'a little more consistent'. They said recalibrating 'may have helped', as their first attempt 'did not align with manufacturer instructions', and that dose finishing seemed necessary for now.",
      "status": "supported",
      "verifiedAt": "2026-12-14",
      "evidence": [{"sourceId": "coffeetime-4009", "locator": "Post 1 (Dazzer12, 2026-12-01) and post 83 (Dazzer12, 2026-12-07)"}]
    },
    {
      "id": "blind-test-vs-encore-esp-pro",
      "statement": "Whether a Tom's Guide blind taste test found the Mazzer Philos and the Baratza Encore ESP Pro indistinguishable in espresso drinks is not established.",
      "status": "unknown",
      "verifiedAt": "2026-12-17",
      "evidence": [{"sourceId": "tomsguide-blind-test", "locator": "Not read: article body not returned (US and /uk/ editions fetched; only site navigation loaded)"}],
      "note": "Search snippets only: reviewer Erin Bashford, a draw, with the Philos winning a flat white round and the Encore ESP Pro an Americano round, on a Breville Bambino. One snippet suggests the US and UK editions report the flat white round differently. Re-fetch before use."
    },
    {
      "id": "burr-spec-and-versions",
      "statement": "The Philos burr type and size, its hopper and single-dose versions, and its GB and US variants are not confirmed from a manufacturer page.",
      "status": "unknown",
      "verifiedAt": "2026-12-17",
      "evidence": [{"sourceId": "mazzer-philos-page", "locator": "Not read: HTTP 500"}],
      "note": "Snippets describe 64 mm I200D flat burrs, unverified. The manual on this card doesn't give market variants."
    }
  ]
}
```
