# Eureka Mignon Libra 65 All Purpose

```json
{
  "schemaVersion": 1,
  "id": "eureka-mignon-libra-65-all-purpose",
  "name": "Eureka Mignon Libra 65 All Purpose",
  "category": "grinders",
  "updatedAt": "2026-12-19",
  "variants": [],
  "sources": [
    {"id": "libra65-page", "url": "https://www.eureka.co.it/en/products/eureka+1920/mignon+grinders/libra+range/115/", "type": "manufacturer", "accessedAt": "2026-12-19"},
    {"id": "libra65-brochure", "url": "https://www.eureka.co.it/public/files/catalogo/115/Mignon_LIbra_65_All_Purpose.pdf", "type": "manufacturer", "accessedAt": "2026-11-27"},
    {"id": "libra65-manual", "url": "https://www.eureka.co.it/public/files/catalogo/115/Mignon_Libra_65_All_Purpose_User_Manual.pdf", "type": "manufacturer", "accessedAt": "2026-11-27"},
    {"id": "espressooutlet-libra65", "url": "https://espressooutlet.com/products/eureka-mignon-libra-65-ap-grinder-with-grind-by-weight-black", "type": "merchant", "accessedAt": "2026-12-19"}
  ],
  "claims": [
    {
      "id": "height",
      "statement": "Eureka's own figures for the Libra 65 AP's height disagree. The product page and brochure give 390 mm (about 15.4 in) with 124 x 192 mm footprint. The user manual gives 406 mm (about 16.0 in) with 140 x 228 mm.",
      "status": "disputed",
      "verifiedAt": "2026-12-19",
      "evidence": [
        {"sourceId": "libra65-page", "locator": "Technical specifications: 'Height 390 mm'"},
        {"sourceId": "libra65-brochure", "locator": "p. 2, DIMENSIONS: 'Height 390 mm'"},
        {"sourceId": "libra65-manual", "locator": "p. 31, '2 Technical data': 'Height (mm) 406', 'Width (mm) 140', 'Depth (mm) 228'"}
      ],
      "note": "All three read in full (page this run, brochure and manual from the catalog copy retrieved 2026-11-27). None says how height is measured. Plan with the taller 406 mm until settled."
    },
    {
      "id": "hopper-capacity",
      "statement": "Eureka lists a 350 g bean hopper for the Libra 65 AP.",
      "status": "supported",
      "verifiedAt": "2026-12-19",
      "evidence": [
        {"sourceId": "libra65-page", "locator": "Technical specifications: 'Bean hopper capacity 350 gr'"},
        {"sourceId": "libra65-manual", "locator": "p. 31, 'Hopper capacity (g) 350'"}
      ]
    },
    {
      "id": "no-alternative-hopper-listed",
      "statement": "Eureka's Libra 65 AP page lists only the 350 g hopper; its suggested accessories (dosing funnel, drawers, tampers, leveler, mat kit, knock box) include no shorter or alternative hopper.",
      "status": "supported",
      "verifiedAt": "2026-12-19",
      "evidence": [{"sourceId": "libra65-page", "locator": "Technical specifications and 'Suggested Accessories'"}],
      "note": "Retailer snippets say Eureka's separate 'short hopper' is listed for the Atom, Olympus, Zenith and NS MDX, not the Libra; those pages (clivecoffee.com) return 403 and were not read."
    },
    {
      "id": "fill-from-top",
      "statement": "The manual's filling steps: close the bean container with the tab at its base, remove the lid, fill with beans, refit the lid and pull the tab. The container is fixed with a screw at the back.",
      "status": "supported",
      "verifiedAt": "2026-11-27",
      "evidence": [{"sourceId": "libra65-manual", "locator": "p. 32, '4 Locking the container' and '5.1 Preliminary operations'"}]
    },
    {
      "id": "us-availability",
      "statement": "US sale of the Libra 65 AP, and its US name and SKU, could not be confirmed from a manufacturer or distributor page.",
      "status": "unknown",
      "verifiedAt": "2026-12-19",
      "evidence": [{"sourceId": "espressooutlet-libra65", "locator": "Not read: HTTP 429"}],
      "note": "Catalog marketChecks: US 'unconfirmed'; Eureka's direct shop excludes the US. Whole Latte Love and Seattle Coffee Gear pages returned 429 this run."
    }
  ]
}
```
