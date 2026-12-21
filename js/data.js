// ==========================================================================
// Honolulu Ceramic Pro - site data
// ==========================================================================

export const BRAND = {
  name: "Honolulu Ceramic Pro",
  phoneDisplay: "(509) 512-6062",
  phoneHref: "tel:+15095126062",
  email: "vladsch7@gmail.com",
  web3formsKey: ""
};

export const SERVICES = [
  {
    id: "stage1",
    index: "01",
    shortTitle: "Stage 1 Polishing",
    title: "Stage 1 Polishing",
    subtitle: "1-Pass Gloss Refresh",
    zone: "paint",
    camPreset: "hood",
    baseLow: 320,
    baseHigh: 440,
    hrsLow: 3,
    hrsHigh: 4,
    scalesBySize: true,
    image: "images/svc-stage1-shine.webp?v=4",
    description:
      "A single machine polish pass that clears light wash swirls, water haze, and dullness. It brings back a deep, fresh shine fast, and works great if your paint is already in decent shape.",
    specs: [
      { k: "What It Fixes", v: "Light swirls, haze & dull paint" },
      { k: "How Much Clears", v: "Around 70% of light marks gone" },
      { k: "Best For", v: "Newer cars, motorcycles & boats" },
      { k: "Time", v: "3-4 hrs · Mobile at your place" }
    ]
  },
  {
    id: "stage2",
    index: "02",
    shortTitle: "Stage 2 Polishing",
    title: "Stage 2 Polishing",
    subtitle: "2-Pass Deep Polish",
    zone: "paint",
    camPreset: "hood",
    baseLow: 580,
    baseHigh: 760,
    hrsLow: 5,
    hrsHigh: 7,
    scalesBySize: true,
    image: "images/work-car-polishing.webp?v=2",
    description:
      "A big step up from Stage 1. I do two full machine passes: first a deeper cut to take out heavier scratches, sun fade, and stubborn swirls, then a fine finishing pass for a clean mirror gloss.",
    specs: [
      { k: "Why Better Than Stage 1", v: "2 passes instead of 1, clears deeper marks" },
      { k: "How Much Clears", v: "90%+ of swirls & scratches gone" },
      { k: "Best For", v: "Black/dark paint, older cars & heavy swirls" },
      { k: "Time", v: "5-7 hrs · Mobile at your place" }
    ]
  },
  {
    id: "headlights",
    index: "03",
    shortTitle: "Headlight Polishing",
    title: "Headlight Polishing",
    subtitle: "Clear Foggy Lenses",
    zone: "headlights",
    camPreset: "headlights",
    baseLow: 120,
    baseHigh: 160,
    hrsLow: 1,
    hrsHigh: 1,
    scalesBySize: false,
    image: "images/svc-headlight-split.webp",
    description:
      "I restore cloudy, yellowed, or sun-faded headlights back to crystal clear, then seal them with a UV ceramic coat so they stay clear and light up the road better at night.",
    specs: [
      { k: "What It Fixes", v: "Foggy, yellow & hazy headlight lenses" },
      { k: "Stays Clear", v: "UV clear seal blocks Hawaiʻi sun" },
      { k: "Result", v: "Cleaner look & brighter night beam" },
      { k: "Time", v: "About 1 hr · Mobile at your place" }
    ]
  },
  {
    id: "ceramic",
    index: "04",
    shortTitle: "Ceramic Coating",
    title: "Ceramic Coating",
    subtitle: "Long-Term Paint Shield",
    zone: "ceramic",
    camPreset: "hero",
    baseLow: 480,
    baseHigh: 680,
    hrsLow: 2,
    hrsHigh: 3,
    scalesBySize: true,
    image: "images/svc-boat-ceramic.webp",
    description:
      "A clear, durable layer that locks in your shine for years. Rain, road grime, salty ocean air, and strong Honolulu sun wash right off, making regular washes way easier.",
    specs: [
      { k: "What It Does", v: "Locks in gloss & makes water bead off" },
      { k: "Oʻahu Protection", v: "Fights UV sun fade & salty ocean air" },
      { k: "Works On", v: "Cars, motorcycles & boat hulls" },
      { k: "Best Combo", v: "Add after Stage 1 or Stage 2 Polishing" }
    ]
  }
];

export const OAHU_ZONES = [
  {
    id: "honolulu",
    name: "Honolulu / Makiki",
    shortName: "Honolulu HQ",
    lat: 21.3046,
    lng: -157.8404,
    coordsLabel: "21°18′N · 157°50′W · 96822",
    zoom: 15,
    pinAnchor: "top",
    eta: "BASE HQ",
    via: "HONOLULU BASE · 96822",
    route: [],
    desc: "Based in Honolulu (96822), coming straight to driveways, carports, and approved garages."
  },
  {
    id: "waikiki",
    name: "Waikīkī / Ala Moana",
    shortName: "Waikīkī",
    lat: 21.2793,
    lng: -157.8292,
    coordsLabel: "21°16′N · 157°49′W · SOUTH SHORE",
    zoom: 15,
    pinAnchor: "left",
    eta: "10 MIN",
    via: "2.4 MI · SOUTH SHORE",
    route: [
      [21.3046, -157.8404],
      [21.2980, -157.8425],
      [21.2908, -157.8432],
      [21.2856, -157.8376],
      [21.2793, -157.8292]
    ],
    desc: "Coastal vehicles & residential garages exposed to ocean salt air."
  },
  {
    id: "kahala",
    name: "Kāhala",
    shortName: "Kāhala",
    lat: 21.2738,
    lng: -157.7852,
    coordsLabel: "21°16′N · 157°47′W · KĀHALA",
    zoom: 15,
    pinAnchor: "bottom",
    eta: "15 MIN",
    via: "5.2 MI · VIA H-1 EAST",
    route: [
      [21.3046, -157.8404],
      [21.2965, -157.8280],
      [21.2912, -157.8130],
      [21.2835, -157.7985],
      [21.2775, -157.7910],
      [21.2738, -157.7852]
    ],
    desc: "Full correction & flagship ceramic performed in private driveways."
  },
  {
    id: "hawaiikai",
    name: "Hawaiʻi Kai",
    shortName: "Hawaiʻi Kai",
    lat: 21.2814,
    lng: -157.7042,
    coordsLabel: "21°16′N · 157°42′W · EAST OʻAHU",
    zoom: 15,
    pinAnchor: "right",
    eta: "22 MIN",
    via: "11 MI · VIA KALANIANAʻOLE",
    route: [
      [21.3046, -157.8404],
      [21.2950, -157.8240],
      [21.2848, -157.7980],
      [21.2816, -157.7750],
      [21.2808, -157.7520],
      [21.2836, -157.7300],
      [21.2814, -157.7042]
    ],
    desc: "Pop-up shade & deionized rinse for marina-side UV defense."
  },
  {
    id: "kailua",
    name: "Kailua / Lanikai",
    shortName: "Kailua",
    lat: 21.3972,
    lng: -157.7394,
    coordsLabel: "21°23′N · 157°44′W · WINDWARD",
    zoom: 15,
    pinAnchor: "right",
    eta: "24 MIN",
    via: "12 MI · VIA PALI HWY",
    route: [
      [21.3046, -157.8404],
      [21.3185, -157.8495],
      [21.3370, -157.8345],
      [21.3575, -157.8105],
      [21.3712, -157.7900],
      [21.3785, -157.7680],
      [21.3885, -157.7510],
      [21.3972, -157.7394]
    ],
    desc: "Windward salt-air decontamination, paint polishing & ceramic."
  },
  {
    id: "kaneohe",
    name: "Kāneʻohe",
    shortName: "Kāneʻohe",
    lat: 21.4180,
    lng: -157.8036,
    coordsLabel: "21°25′N · 157°48′W · WINDWARD",
    zoom: 15,
    pinAnchor: "top",
    eta: "22 MIN",
    via: "11 MI · VIA LIKELIKE / H-3",
    route: [
      [21.3046, -157.8404],
      [21.3195, -157.8565],
      [21.3385, -157.8620],
      [21.3635, -157.8470],
      [21.3855, -157.8260],
      [21.4045, -157.8110],
      [21.4180, -157.8036]
    ],
    desc: "Rain-heavy windward ceramic protection & optical headlight polishing."
  },
  {
    id: "pearlcity",
    name: "Pearl City / ʻAiea",
    shortName: "Pearl City",
    lat: 21.3972,
    lng: -157.9733,
    coordsLabel: "21°23′N · 157°58′W · CENTRAL",
    zoom: 15,
    pinAnchor: "top",
    eta: "20 MIN",
    via: "12 MI · VIA H-1 WEST",
    route: [
      [21.3046, -157.8404],
      [21.3200, -157.8610],
      [21.3395, -157.8890],
      [21.3595, -157.9160],
      [21.3775, -157.9430],
      [21.3905, -157.9615],
      [21.3972, -157.9733]
    ],
    desc: "Home or workplace appointments across Central Oʻahu."
  },
  {
    id: "kapolei",
    name: "Kapolei / Ko Olina",
    shortName: "Kapolei",
    lat: 21.3356,
    lng: -158.0815,
    coordsLabel: "21°20′N · 158°04′W · WEST OʻAHU",
    zoom: 15,
    pinAnchor: "top",
    eta: "34 MIN",
    via: "22 MI · VIA H-1 WEST",
    route: [
      [21.3046, -157.8404],
      [21.3200, -157.8610],
      [21.3450, -157.8960],
      [21.3740, -157.9380],
      [21.3920, -157.9740],
      [21.3925, -158.0060],
      [21.3740, -158.0340],
      [21.3510, -158.0620],
      [21.3356, -158.0815]
    ],
    desc: "West Oʻahu high-UV ceramic protection & headlight restoration."
  }
];
