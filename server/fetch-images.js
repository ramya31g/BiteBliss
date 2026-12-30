const fs = require('node:fs');
const path = require('node:path');

const outDir = path.join(__dirname, '..', 'public', 'images', 'products');
fs.mkdirSync(outDir, { recursive: true });

// Keep the 10 bespoke AI-generated studio photos untouched!
const AI_PROTECTED = new Set([
  'pastel-princess-birthday-cake.jpg',
  'ivory-pearl-wedding-cake.jpg',
  'classic-black-forest-cake.jpg',
  'velvet-white-forest-cake.jpg',
  'pink-strawberry-drip-cake.jpg',
  'tropical-pineapple-cream-cake.jpg',
  'teddy-cloud-theme-cake.jpg',
  'eggless-rasmalai-fusion-cake.jpg',
  'strawberry-swirl-cupcakes.jpg',
  'pastel-glazed-artisan-donuts.jpg',
]);

// Map each of the remaining 32 products to a distinct, real, appetizing Wikipedia/Commons photo
const targets = [
  ['confetti-berry-birthday-cake.jpg', ['Birthday_cake', 'Funfetti_cake'], 'birthday cake candles'],
  ['rose-gold-anniversary-cake.jpg', ['Layer_cake', 'Pink_cake'], 'pink buttercream cake'],
  ['belgian-dark-chocolate-cake.jpg', ['Chocolate_cake', 'Devil%27s_food_cake'], 'chocolate cake ganache'],
  ['ferrero-hazelnut-crunch-cake.jpg', ['Hazelnut_cake', 'Prinzregententorte', 'Dobos_torte'], 'chocolate hazelnut cake'],
  ['signature-red-velvet-cake.jpg', ['Red_velvet_cake'], 'red velvet cake'],
  ['heart-red-velvet-cake.jpg', ['Raspberry_cake', 'Charlotte_(cake)'], 'raspberry cream cake'],
  ['caramel-butterscotch-crunch-cake.jpg', ['Caramel_cake', 'Esterh%C3%A1zy_torte'], 'butterscotch caramel cake'],
  ['fresh-strawberry-shortcake.jpg', ['Shortcake', 'Strawberry_cake'], 'strawberry shortcake'],
  ['custom-photo-frame-cake.jpg', ['Wedding_cake', 'Fondant_icing'], 'white frosting cake'],
  ['blush-orchid-designer-cake.jpg', ['Buttercream', 'Sponge_cake'], 'floral cake buttercream'],
  ['gilded-macaron-crown-cake.jpg', ['Chantilly_cake', 'G%C3%A2teau'], 'macaron cake'],
  ['pastel-unicorn-theme-cake.jpg', ['Rainbow_cake', 'Battenberg_cake'], 'rainbow layer cake'],
  ['eggless-mango-passion-cake.jpg', ['Mango_cake', 'Mango_mousse'], 'mango cake'],
  ['artisan-exotic-fruit-cake.jpg', ['Pavlova', 'Fruit_tart'], 'fresh fruit cake'],
  ['blueberry-compote-gateau.jpg', ['Blueberry_cake', 'Blueberry_pie'], 'blueberry cake'],
  ['biscoff-lotus-cream-cake.jpg', ['Speculoos', 'Medovik'], 'caramel layered cake'],
  ['salted-caramel-choco-cupcakes.jpg', ['Cupcake'], 'chocolate cupcake'],
  ['fudge-walnut-brownie-box.jpg', ['Chocolate_brownie'], 'walnut brownie'],
  ['nutella-swirl-brownies.jpg', ['Blondie_(confection)', 'Fudge'], 'chocolate fudge brownie'],
  ['blueberry-baked-cheesecake.jpg', ['Cheesecake'], 'blueberry cheesecake'],
  ['biscoff-no-bake-cheesecake.jpg', ['Basque_cheesecake', 'Caramel'], 'cheesecake slice'],
  ['brown-butter-choco-chip-cookies.jpg', ['Chocolate_chip_cookie'], 'chocolate chip cookies'],
  ['parisian-pastel-macarons.jpg', ['Macaron'], 'french macarons'],
  ['french-opera-pastry-slice.jpg', ['Opera_cake', 'Sacher-Torte'], 'opera cake'],
  ['artisan-chocolate-truffle-box.jpg', ['Chocolate_truffle'], 'chocolate truffles'],
  ['red-velvet-dessert-jar.jpg', ['Trifle', 'Parfait'], 'trifle glass dessert'],
  ['double-choco-blueberry-muffins.jpg', ['Muffin'], 'blueberry muffin'],
  ['classic-mascarpone-tiramisu.jpg', ['Tiramisu'], 'tiramisu'],
  ['belgian-strawberry-waffle.jpg', ['Belgian_waffle', 'Waffle'], 'belgian waffle strawberry'],
  ['silk-chocolate-mousse-pudding.jpg', ['Chocolate_mousse', 'Chocolate_pudding'], 'chocolate mousse'],
  ['rose-pistachio-ice-cream-tub.jpg', ['Sundae', 'Strawberry_ice_cream'], 'ice cream sundae'],
  ['pastel-sprinkle-cake-pops.jpg', ['Cake_pop'], 'cake pop'],
];

const UA = 'BiteBlissBakery/1.0 (https://bitebliss.in; hello@bitebliss.in)';

async function getWikiImage(titles) {
  for (const title of titles) {
    try {
      const res = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${title}`, {
        headers: { 'User-Agent': UA },
      });
      if (!res.ok) continue;
      const data = await res.json();
      const url = data.originalimage?.source || data.thumbnail?.source;
      if (url && /\.(jpg|jpeg|png|webp)(\?|$)/i.test(url)) {
        // Use a crisp 900px thumbnail if available or original
        if (data.thumbnail?.source) {
          return {
            url: data.thumbnail.source.replace(/\/\d+px-/, '/800px-'),
            fallback: data.thumbnail.source,
            original: url,
            source: `wiki:${title}`,
          };
        }
        return { url, fallback: url, original: url, source: `wiki:${title}` };
      }
    } catch {
      // continue
    }
  }
  return null;
}

async function downloadFirstValid(candidates) {
  for (const u of candidates) {
    if (!u) continue;
    try {
      const res = await fetch(u, { headers: { 'User-Agent': UA } });
      if (!res.ok) continue;
      const ct = res.headers.get('content-type') || '';
      if (!ct.startsWith('image/')) continue;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > 10000) return buf;
    } catch {
      // try next
    }
  }
  return null;
}

async function run() {
  const usedUrls = new Set();
  let ok = 0;
  let fail = 0;

  for (const [filename, wikiTitles] of targets) {
    if (AI_PROTECTED.has(filename)) continue;
    const dest = path.join(outDir, filename);

    // Overwrite earlier random Commons matches to ensure accurate appetizing photos
    const imgInfo = await getWikiImage(wikiTitles);
    if (imgInfo && !usedUrls.has(imgInfo.original)) {
      const buf = await downloadFirstValid([imgInfo.url, imgInfo.fallback, imgInfo.original]);
      if (buf) {
        usedUrls.add(imgInfo.original);
        fs.writeFileSync(dest, buf);
        ok++;
        console.log(`OK ${filename} (${Math.round(buf.length / 1024)}KB) <- ${imgInfo.source}`);
        await new Promise((r) => setTimeout(r, 80));
        continue;
      }
    }
    fail++;
    console.log(`FAIL ${filename}`);
  }

  console.log(`\nSummary: OK ${ok}/${targets.length}, Failed ${fail}`);
}

run();
