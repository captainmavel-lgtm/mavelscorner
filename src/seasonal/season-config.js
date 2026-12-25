/* Seasonal experience: "A Gift from Mavel's Corner" (Christmas 2026 and New Year 2027).
   All dates are explicit UTC timestamps (Ghana time is GMT). The start is inclusive and the end is exclusive.
   Nothing here repeats in a later year: after the last "end" the controller does nothing at all.
   The words live here, separate from the photographs. */
window.MC_SEASONS = {
  version: "1",
  base: "/seasonal/",
  previewOverride: true, // honoured only on localhost and Netlify branch or deploy-preview addresses
  seasons: [
    {
      key: "christmas",
      start: "2026-12-25T00:00:00Z",
      end: "2027-01-01T00:00:00Z",
      seenKey: "mc_christmas_2026_seen",
      fxKey: "mc_christmas_2026_fx",
      ornament: "christmas-ornament.svg",
      tip: "A Christmas gift for you",
      ornamentLabel: "A Christmas gift for you. Open the Christmas greeting.",
      image: { src: "img/christmas-bethlehem-2026.webp", small: "img/christmas-bethlehem-2026-800.webp", width: 1254, height: 1254,
               alt: "Mary and Joseph look down at the infant Jesus in a manger beneath the star of Bethlehem.", posMobile: "50% 33%", posDesktop: "50% 50%" },
      card: {
        eyebrow: "A GIFT FROM MAVEL\u2019S CORNER",
        title: "Merry Christmas",
        lead: "The greatest gift was given to us in a manger.",
        body: "May the birth of Jesus fill your heart with peace, renew your hope and remind you that God\u2019s love has never left you.",
        scripture: "\u201CFor unto us a child is born, unto us a son is given.\u201D",
        reference: "Isaiah 9:6 (KJV)",
        closing: "With love,",
        signature: "Mavel\u2019s Corner",
        tagline: "Faith. Hope. Second Chances.",
        primary: { label: "Read Our Christmas Message", href: "/blog/the-silence-broke-at-bethlehem/" },
        secondary: "Continue to Website"
      },
      particles: { kind: "christmas", durationMs: 12000 }
    },
    {
      key: "newyear",
      start: "2027-01-01T00:00:00Z",
      end: "2027-02-01T00:00:00Z",
      seenKey: "mc_newyear_2027_seen",
      fxKey: "mc_newyear_2027_fx",
      ornament: "new-year-2027-ornament.svg",
      tip: "A New Year blessing for you",
      ornamentLabel: "A New Year blessing for you. Open the New Year greeting.",
      image: { src: "img/new-year-sunrise-2027.webp", small: "img/new-year-sunrise-2027-800.webp", width: 1254, height: 1254,
               alt: "A traveller follows a winding path through olive trees toward sunrise over the hills.", posMobile: "50% 57%", posDesktop: "50% 50%" },
      card: {
        eyebrow: "A NEW YEAR BLESSING FROM MAVEL\u2019S CORNER",
        title: "Welcome to 2027",
        lead: "A new year. A renewed hope. Another opportunity to walk with God.",
        body: "May this be a year of faith, restoration and divine direction. May God order your steps, strengthen your heart and carry you through every season.",
        scripture: "\u201CBehold, I will do a new thing; now it shall spring forth; shall ye not know it?\u201D",
        reference: "Isaiah 43:19 (KJV)",
        closing: "With love,",
        signature: "Mavel\u2019s Corner",
        tagline: "Faith. Hope. Second Chances.",
        primary: { label: "Start a Devotional Plan", href: "/reading-plans/" },
        secondary: "Continue to Website"
      },
      particles: { kind: "newyear", durationMs: 12000 }
    }
  ]
};
