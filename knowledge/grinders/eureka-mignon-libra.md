# Eureka Mignon Libra

```json
{
  "schemaVersion": 1,
  "id": "eureka-mignon-libra",
  "name": "Eureka Mignon Libra",
  "category": "grinders",
  "updatedAt": "2026-12-19",
  "variants": [],
  "sources": [
    {"id": "libra-handbook", "url": "https://www.eureka.co.it/public/files/catalogo/117/User%20Manual%20-%20Mignon%20Libra.pdf", "type": "manufacturer", "accessedAt": "2026-11-26"},
    {"id": "libra-spec-sheet", "url": "https://www.eureka.co.it/public/files/catalogo/117/Mignon_Libra.pdf", "type": "manufacturer", "accessedAt": "2026-11-26"},
    {"id": "wll-libra-ap", "url": "https://www.wholelattelove.com/products/eureka-mignon-libra-ap-weight-based-coffee-grinder", "type": "merchant", "accessedAt": "2026-12-19"},
    {"id": "scg-libra", "url": "https://seattlecoffeegear.com/products/eureka-mignon-libra-espresso-grinder", "type": "merchant", "accessedAt": "2026-12-19"}
  ],
  "claims": [
    {
      "id": "height-standard-hopper",
      "statement": "Eureka gives the Mignon Libra (55 mm burrs) a height of 390 mm (about 15.4 in) with its 300 g bean hopper. Width 124 mm, depth 192-193 mm.",
      "status": "supported",
      "verifiedAt": "2026-11-26",
      "evidence": [
        {"sourceId": "libra-handbook", "locator": "p. 24, '2 Technical data': 'Hopper capacity (g) 300 (510)', 'Height (mm) 390 (430)'"},
        {"sourceId": "libra-spec-sheet", "locator": "p. 2, DIMENSIONS: 'Height 390 mm', 'Bean hopper capacity 300 g'"}
      ],
      "note": "The spec sheet and handbook do not say how height is measured; with the 300 g hopper listed alongside, 390 mm is read as the assembled height with the standard hopper and lid."
    },
    {
      "id": "height-large-hopper",
      "statement": "The Libra handbook lists a second, bracketed configuration: a 510 g hopper and a height of 430 mm (about 16.9 in). It does not name that hopper or say how it is supplied.",
      "status": "supported",
      "verifiedAt": "2026-11-26",
      "evidence": [{"sourceId": "libra-handbook", "locator": "p. 24, '2 Technical data': 'Hopper capacity (g) 300 (510)', 'Height (mm) 390 (430)'"}]
    },
    {
      "id": "fill-from-top",
      "statement": "The handbook's filling steps: close the bean container with the tab at its base, remove the lid, fill the container with beans, put the lid back on and pull the tab to let the beans through. Filling is done from the top, so the lid has to come off upward.",
      "status": "supported",
      "verifiedAt": "2026-11-26",
      "evidence": [{"sourceId": "libra-handbook", "locator": "p. 25, '5.1 Preliminary operations'"}]
    },
    {
      "id": "hopper-screw-fixed",
      "statement": "The bean container is held in its seat by a locking screw at the back of the grinder, so it is not designed to be lifted off for each refill.",
      "status": "supported",
      "verifiedAt": "2026-11-26",
      "evidence": [{"sourceId": "libra-handbook", "locator": "p. 25, '4 Locking the container' and part 16 'Coffee bean container fixing screw'"}]
    },
    {
      "id": "us-availability",
      "statement": "Whether and under what name Eureka's Mignon Libra is sold in the US could not be confirmed.",
      "status": "unknown",
      "verifiedAt": "2026-12-19",
      "evidence": [
        {"sourceId": "wll-libra-ap", "locator": "Not read: HTTP 429"},
        {"sourceId": "scg-libra", "locator": "Not read: HTTP 429"}
      ],
      "note": "US retailer pages returned 429 this run. The catalog lists the Libra only through Eureka's direct EU/GB shop, via a bundle page, so no plain market product page has been recorded for GB either."
    }
  ]
}
```
