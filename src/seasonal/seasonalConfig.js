/*
|--------------------------------------------------------------------------
| Seasonal decorations — the ONE place to switch them on, off or edit
|--------------------------------------------------------------------------
|
| HOW TO…
|
|   Turn everything off now ...... SEASONAL_ENABLED = false
|   Turn off one area ............. pages.<area>.enabled = false
|                                   (home = landing page, buyer = every buyer
|                                   page, seller = every seller page)
|   Change dates .................. `starts` / `ends` (inclusive, Kenya time).
|                                   Outside them nothing shows, so this season
|                                   removes itself after `ends`.
|   Change wording / links ........ phases[].messages.<area>
|   Change graphics ............... any `look` (see LOOK below)
|   Remove the feature entirely ... delete src/seasonal/ and the one-line
|                                   <Seasonal… /> uses (search "seasonal" in src/)
|
| GRAPHICS ARE LAYERED — later wins:
|
|   SEASON.look                          the whole season, every page
|   → phases[].look                      one phase (e.g. New Year), every page
|   → pages.<area>.look                  one area, every phase
|   → phases[].messages.<area>.look      one area in one phase
|
| So to give only sellers a different picture, set pages.seller.look.art.
|
| LOOK — every field is optional:
|
|   art           Picture beside the greeting. One of the built-in drawings:
|                 "tree", "gift", "star", "ornament", "fireworks", "lantern"
|                 — or an emoji like "🎁" — or an image path/URL like
|                 "/seasonal/my-banner.png" (put files in public/seasonal/).
|   heroArt       Same choices, drawn large on the home page hero (home only).
|   background    Any CSS background, e.g. a gradient.
|   titleColor    Greeting title colour.
|   textColor     Message text colour.
|   buttonColor / buttonTextColor
|   lights        true / false — string of lights along the top.
|   lightColors   The bulbs' colours, repeated in order.
|   sparkles      true / false — twinkling symbols over the home hero.
|   sparkleSymbol e.g. "✦", "★", "❄", "✨"
|   sparkleColor
|
| Each person can close the banner; it stays closed on that device for the
| rest of that phase, then the next phase's greeting shows again.
| Next year: copy this season, change `id`, the dates and the words.
|
|--------------------------------------------------------------------------
*/

export const SEASONAL_ENABLED = true;

export const SEASON = {
  // Part of the "closed banner" memory key — change it and everyone sees it again.
  id: "festive-2026",

  starts: "2026-12-01",
  ends: "2027-01-05",

  // Defaults for every page and phase.
  look: {
    art: "tree",
    heroArt: "tree",
    background: "linear-gradient(120deg, #06331d 0%, #0b6b3a 55%, #7a1322 120%)",
    titleColor: "#ffd36b",
    textColor: "rgba(255,255,255,0.9)",
    buttonColor: "#ffd36b",
    buttonTextColor: "#06331d",
    lights: true,
    lightColors: ["#ffcf4a", "#ff5a5f", "#6fe3a1", "#ffffff"],
    sparkles: true,
    sparkleSymbol: "✦",
    sparkleColor: "rgba(255, 223, 128, 0.9)",
  },

  pages: {
    home: {
      enabled: true,
      look: {},
    },
    buyer: {
      enabled: true,
      look: { art: "gift" },
    },
    seller: {
      enabled: true,
      look: {
        art: "lantern",
        background: "linear-gradient(120deg, #3a0d14 0%, #7a1322 55%, #0b6b3a 130%)",
      },
    },
  },

  /*
   * The season moves through phases by date: the first phase whose `until`
   * date hasn't passed is shown.
   *
   * Keep claims honest: no discounts or offers unless they exist.
   */
  phases: [
    {
      key: "christmas",
      until: "2026-12-26",
      title: "Merry Christmas · Heri ya Krismasi",
      look: {},
      messages: {
        home: {
          text: "Find gifts and festive essentials from sellers near you.",
          cta: { label: "Shop the season", to: "/products" },
        },
        buyer: {
          text: "Shopping for gifts? Pay with M-PESA and your money stays safe until your order is delivered.",
          cta: { label: "Browse gifts", to: "/products" },
        },
        seller: {
          text: "Buyers are shopping for the holidays. Keep your stock up to date and bring sold items in within 36 hours.",
          cta: { label: "Add a product", to: "/seller/products/new" },
        },
      },
    },
    {
      key: "new-year",
      until: "2027-01-05",
      title: "Happy New Year · Heri ya Mwaka Mpya",
      // Every page switches to fireworks for New Year unless a page says otherwise.
      look: {
        art: "fireworks",
        heroArt: "fireworks",
        background: "linear-gradient(120deg, #0d1330 0%, #1d2a6b 60%, #0b6b3a 130%)",
        lightColors: ["#ffd36b", "#9ad0ff", "#ffffff", "#ff9ad5"],
        sparkleSymbol: "✨",
      },
      messages: {
        home: {
          text: "Start 2027 with everything you need, from sellers you can trust.",
          cta: { label: "Start shopping", to: "/products" },
        },
        buyer: {
          text: "Thank you for shopping with Biashnet this year. Here's to 2027!",
          cta: { label: "See what's new", to: "/products" },
          look: { art: "fireworks" },
        },
        seller: {
          text: "Thank you for selling with Biashnet. Refresh your listings for the new year.",
          cta: { label: "My products", to: "/seller/products" },
          look: { art: "star" },
        },
      },
    },
  ],
};
