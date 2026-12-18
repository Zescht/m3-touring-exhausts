// ────────────────────────────────────────────────────────────────────────────
//  The exhausts on the site. Every page reads this one list.
//
//  To add an exhaust: copy one block, fill it in, save, then run
//      python -I tools/build_audio.py
//  which downloads the sound, cuts the clip and draws its waveform (see README.md).
//
//  The site always lists them alphabetically by brand, whatever the order here.
//
//  id        short name, lower case, no spaces (used for file names: audio/<id>.m4a)
//  brand     the name as shown everywhere (all pages size their headlines so the longest one fits)
//  price     in euro, as a number: 3520 or 5918.90
//  option    optional add-on with its own price (shows a toggle, e.g. GRAIL downpipe)
//  shop      link to the product page
//  video     YouTube video id, start = second the video starts at
//  clip      [from, to] in seconds: the part of the video that becomes the sound clip
//  img       product photo in site/img; imgKind 'cut' = show the whole picture, 'photo' = crop to a square
// ────────────────────────────────────────────────────────────────────────────
window.EXHAUSTS = [
  {
    id: 'akrapovic', brand: 'AKRAPOVIČ', price: 7252,
    shop: 'https://www.akrapovic.com/de/car/product/22818/BMW/M3-G80-G81-OPF-GPF/2026?brandId=19&modelId=1190&yearId=8319',
    video: 'htL7Uage_iU', start: 14, clip: [14, 31.2],
    img: 'img/akrapovic.webp', imgKind: 'cut',
  },
  {
    id: 'btm', brand: 'BTM', price: 4899,
    shop: 'https://shop.btm-turbo.de/btm-abgasanlage-bmw-m3-m4-g8x-inkl-lci/',
    video: '28bA1hFT--A', start: 457, clip: [457, 502],
    img: 'img/btm.webp', imgKind: 'photo',
  },
  {
    id: 'capristo', brand: 'CAPRISTO', price: 5320,
    shop: 'https://capristo.de/p/02bm07403025-abgasanlage-mit-elektrischen-klappen-schrager-schnitt',
    video: '0mCHSpyU8LU', start: 0, clip: [0, 30.3],
    img: 'img/capristo.webp', imgKind: 'cut',    // Capristo Austria's studio shot, their watermark painted out
  },
  {
    id: 'eisenmann', brand: 'EISENMANN', price: 3590,
    shop: 'https://shop.eisenmann-exhaust-systems.de/en/Rear-Muffler-for-BMW-M-3-Series-Touring/B5470.01104.32-M3-TOURM',
    video: 'D6qsnLhRWYU', start: 0, clip: [0, 34.5],
    img: 'img/eisenmann.webp', imgKind: 'cut',
  },
  {
    id: 'grail', brand: 'GRAIL', price: 3919,
    option: { label: 'With downpipe', price: 5918.90 },
    shop: 'https://grail-automotive.de/products/grail-klappenabgasanlage-ece-passend-f-r-bmw-m3-g8x',
    video: 'j_rL1Mfbw2U', start: 0, clip: [0, 12.7],
    img: 'img/grail.webp', imgKind: 'photo',     // no packshot exists anywhere; under-car photo from a dealer
  },
  {
    id: 'hurricane', brand: 'HURRICANE', price: 2999,
    shop: 'https://www.hurricane-exhaust.de/Hurricane-3-5-Abgasanlage-fuer-BMW-M3-G81-Com.-LCI-530PS/HE10405',
    video: 'vIn7Gs_BvgY', start: 31, clip: [31, 66],
    img: 'img/hurricane.webp', imgKind: 'cut',
  },
  {
    id: 'nap', brand: 'NAP EXCLUSIVE', price: 3590,
    shop: 'https://www.nap-sportauspuff.com/shop/nap-klappenauspuff-passend-fuer-bmw-m3-g80-g81',
    video: 'redIoiZBjkA', start: 16, clip: [16, 50],
    img: 'img/nap.webp', imgKind: 'photo',       // NAP's only studio shot: close-up of the rear silencer
  },
  {
    id: 'remus', brand: 'REMUS', price: 3520,
    shop: 'https://www.remus-exhausts.com/en/products/bundle-1-081021-1000_sportexhaust-for-bmw-m3-g80-g81-m4-g82-g83/',
    video: 's6znGu63XcM', start: 0, clip: [2, 41],
    img: 'img/remus.webp', imgKind: 'cut',
  },
];

// alphabetical everywhere (Č sorts like C)
window.EXHAUSTS.sort((a, b) => a.brand.localeCompare(b.brand, 'de'));
