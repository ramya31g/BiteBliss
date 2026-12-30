require('dotenv').config();
const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const { db, initSchema } = require('./db');

initSchema();

// ============ 1. SEED INITIAL ADMIN (never hardcoded in frontend!) ============
function seedAdmin() {
  const email = (process.env.ADMIN_EMAIL || 'admin@bitebliss.in').toLowerCase();
  const username = (process.env.ADMIN_USERNAME || 'admin').toLowerCase();
  const name = process.env.ADMIN_NAME || 'BiteBliss Admin';

  const existing = db.prepare('SELECT id, username, email FROM admins WHERE email = ? OR username = ?').get(email, username);
  if (existing) {
    console.log(`Admin account already exists: ${existing.email} (${existing.username})`);
    return;
  }

  let plainPassword = process.env.ADMIN_PASSWORD && process.env.ADMIN_PASSWORD.trim();
  let generated = false;
  if (!plainPassword) {
    plainPassword = `BB-${crypto.randomBytes(6).toString('base64url')}!`;
    generated = true;
  }

  const hash = bcrypt.hashSync(plainPassword, 12);
  db.prepare('INSERT INTO admins (name, username, email, password_hash, role) VALUES (?, ?, ?, ?, ?)').run(
    name,
    username,
    email,
    hash,
    'admin'
  );

  console.log('------------------------------------------------------------');
  console.log('Initial Admin Account Created:');
  console.log(`  Email:    ${email}`);
  console.log(`  Username: ${username}`);
  if (generated) {
    console.log(`  Password: ${plainPassword}  (save this securely!)`);
  } else {
    console.log('  Password: [loaded from ADMIN_PASSWORD env]');
  }
  console.log('------------------------------------------------------------');
}

// ============ 2. SEED 30 CATEGORIES (15 Cakes + 15 Desserts) ============
const categoriesData = [
  // Cakes (15)
  ['Birthday Cakes', 'birthday-cakes', 'cake', 'Joyful celebration cakes crowned with sprinkles, swirls & personalized messages.', '/images/products/pastel-princess-birthday-cake.jpg', 1],
  ['Wedding Cakes', 'wedding-cakes', 'cake', 'Timeless multi-tier ivory & floral masterpieces crafted for your big day.', '/images/products/ivory-pearl-wedding-cake.jpg', 2],
  ['Anniversary Cakes', 'anniversary-cakes', 'cake', 'Romantic heart and rose-gold creations celebrating every milestone.', '/images/products/rose-gold-anniversary-cake.jpg', 3],
  ['Chocolate Cakes', 'chocolate-cakes', 'cake', 'Velvety Belgian ganache, hazelnut crunch & decadent cocoa layers.', '/images/products/belgian-dark-chocolate-cake.jpg', 4],
  ['Black Forest Cakes', 'black-forest-cakes', 'cake', 'Classic chocolate sponge, chantilly peaks, ruby cherries & chocolate shavings.', '/images/products/classic-black-forest-cake.jpg', 5],
  ['White Forest Cakes', 'white-forest-cakes', 'cake', 'Snowy white chocolate curls, delicate whipped cream & glossy cherries.', '/images/products/velvet-white-forest-cake.jpg', 6],
  ['Red Velvet Cakes', 'red-velvet-cakes', 'cake', 'Plush crimson sponge paired with signature silky cream cheese frosting.', '/images/products/signature-red-velvet-cake.jpg', 7],
  ['Butterscotch Cakes', 'butterscotch-cakes', 'cake', 'Golden caramel glaze & crunchy handmade praline shards in every slice.', '/images/products/caramel-butterscotch-crunch-cake.jpg', 8],
  ['Strawberry Cakes', 'strawberry-cakes', 'cake', 'Sun-ripened strawberries layered inside cloud-soft blush cream.', '/images/products/pink-strawberry-drip-cake.jpg', 9],
  ['Pineapple Cakes', 'pineapple-cakes', 'cake', 'Light tropical sponge brightened with caramelized pineapple compote.', '/images/products/tropical-pineapple-cream-cake.jpg', 10],
  ['Photo Cakes', 'photo-cakes', 'cake', 'Custom edible-print cakes framing your sweetest captured memories.', '/images/products/custom-photo-frame-cake.jpg', 11],
  ['Designer Cakes', 'designer-cakes', 'cake', 'Couture patisserie art featuring orchids, macarons & edible gold leaf.', '/images/products/blush-orchid-designer-cake.jpg', 12],
  ['Theme Cakes', 'theme-cakes', 'cake', 'Whimsical handcrafted character & baby-shower themed centerpieces.', '/images/products/teddy-cloud-theme-cake.jpg', 13],
  ['Eggless Cakes', 'eggless-cakes', 'cake', '100% pure vegetarian bakes with zero compromise on melt-in-mouth softness.', '/images/products/eggless-rasmalai-fusion-cake.jpg', 14],
  ['Fruit Cakes', 'fruit-cakes', 'cake', 'Jewel-like seasonal fresh fruits nestled atop featherlight chantilly.', '/images/products/artisan-exotic-fruit-cake.jpg', 15],

  // Desserts (15)
  ['Cupcakes', 'cupcakes', 'dessert', 'Fluffy gourmet cupcakes piped high with pastel buttercream swirls.', '/images/products/strawberry-swirl-cupcakes.jpg', 16],
  ['Brownies', 'brownies', 'dessert', 'Fudgy crackle-top Belgian chocolate squares rich with roasted nuts.', '/images/products/fudge-walnut-brownie-box.jpg', 17],
  ['Cheesecakes', 'cheesecakes', 'dessert', 'Creamy baked & silky no-bake cheesecakes with biscuit crusts.', '/images/products/blueberry-baked-cheesecake.jpg', 18],
  ['Donuts', 'donuts', 'dessert', 'Pillow-soft ring donuts glazed in pastel strawberry, vanilla & cocoa.', '/images/products/pastel-glazed-artisan-donuts.jpg', 19],
  ['Cookies', 'cookies', 'dessert', 'Golden brown-butter cookies bursting with melted dark chocolate.', '/images/products/brown-butter-choco-chip-cookies.jpg', 20],
  ['Macarons', 'macarons', 'dessert', 'Crisp-shelled Parisian almond macarons filled with silky ganache.', '/images/products/parisian-pastel-macarons.jpg', 21],
  ['Pastries', 'pastries', 'dessert', 'Single-serve café-style layered slices baked fresh each morning.', '/images/products/french-opera-pastry-slice.jpg', 22],
  ['Chocolate Truffles', 'chocolate-truffles', 'dessert', 'Hand-rolled artisan truffles finished in cocoa, petals & gold leaf.', '/images/products/artisan-chocolate-truffle-box.jpg', 23],
  ['Dessert Jars', 'dessert-jars', 'dessert', 'Cute spoonable glass jars layered with sponge, mousse & crunch.', '/images/products/red-velvet-dessert-jar.jpg', 24],
  ['Muffins', 'muffins', 'dessert', 'Tall bakery muffins overflowing with wild berries and streusel.', '/images/products/double-choco-blueberry-muffins.jpg', 25],
  ['Tiramisu', 'tiramisu', 'dessert', 'Classic Italian espresso-soaked ladyfingers & whipped mascarpone.', '/images/products/classic-mascarpone-tiramisu.jpg', 26],
  ['Waffles', 'waffles', 'dessert', 'Crisp golden Belgian waffles crowned with chocolate & fresh berries.', '/images/products/belgian-strawberry-waffle.jpg', 27],
  ['Puddings', 'puddings', 'dessert', 'Silky spoonfuls of velvety cocoa bean & vanilla mousse pudding.', '/images/products/silk-chocolate-mousse-pudding.jpg', 28],
  ['Ice Cream Desserts', 'ice-cream-desserts', 'dessert', 'Chilled berry & pistachio sundae coupes made for sweet moments.', '/images/products/rose-pistachio-ice-cream-tub.jpg', 29],
  ['Cake Pops', 'cake-pops', 'dessert', 'Bite-sized dipped cake truffles dressed in pastel pearls on sticks.', '/images/products/pastel-sprinkle-cake-pops.jpg', 30],
];

const cakeWeights = JSON.stringify([
  { label: '0.5 kg', multiplier: 1 },
  { label: '1 kg', multiplier: 1.85 },
  { label: '1.5 kg', multiplier: 2.65 },
  { label: '2 kg', multiplier: 3.4 },
]);

const dessertWeights = JSON.stringify([
  { label: 'Box of 2', multiplier: 1 },
  { label: 'Box of 4', multiplier: 1.85 },
  { label: 'Box of 6', multiplier: 2.65 },
  { label: 'Party Box (12)', multiplier: 4.9 },
]);

// ============ 3. SEED 42 UNIQUE PRODUCTS ============
const productsData = [
  // 24 Cakes
  { cat: 'birthday-cakes', name: 'Confetti Berry Birthday Cake', type: 'cake', price: 799, disc: 699, img: 'confetti-berry-birthday-cake.jpg', best: 1, feat: 1, offer: 1, rating: 4.9, rcount: 142, flavours: ['Vanilla Berry', 'Funfetti', 'Strawberry Cream'], short: 'Festive tall vanilla sponge frosted in blush buttercream & rainbow sprinkles.' },
  { cat: 'birthday-cakes', name: 'Pastel Rosette Birthday Cake', type: 'cake', price: 949, disc: 849, img: 'pastel-princess-birthday-cake.jpg', best: 1, feat: 1, isNew: 1, rating: 4.9, rcount: 98, flavours: ['Strawberry', 'Vanilla Bean', 'Rose Milk'], short: 'Ombre blush pink buttercream rosettes accented with luminous edible pearls.' },
  { cat: 'wedding-cakes', name: 'Ivory Pearl Two-Tier Wedding Cake', type: 'cake', price: 3499, disc: 3199, img: 'ivory-pearl-wedding-cake.jpg', feat: 1, offer: 1, rating: 5.0, rcount: 54, flavours: ['Vanilla Almond', 'Champagne Berry', 'White Chocolate'], short: 'Hand-piped two-tier couture wedding cake with fresh blush garden roses.' },
  { cat: 'anniversary-cakes', name: 'Rose Gold Heart Anniversary Cake', type: 'cake', price: 1199, disc: 1049, img: 'rose-gold-anniversary-cake.jpg', best: 1, feat: 1, offer: 1, rating: 4.9, rcount: 87, flavours: ['Red Velvet', 'Chocolate Truffle', 'Rose Lychee'], short: 'Romantic heart silhouette draped in rose-pink cream and edible gold leaf.' },
  { cat: 'chocolate-cakes', name: 'Belgian Dark Chocolate Ganache Cake', type: 'cake', price: 899, disc: 749, img: 'belgian-dark-chocolate-cake.jpg', best: 1, feat: 1, offer: 1, rating: 4.9, rcount: 215, flavours: ['70% Dark Chocolate', 'Salted Caramel Choco', 'Mocha'], short: 'Intense single-origin Belgian cocoa sponge under glossy mirror ganache.' },
  { cat: 'chocolate-cakes', name: 'Ferrero Hazelnut Crunch Cake', type: 'cake', price: 1299, disc: 1149, img: 'ferrero-hazelnut-crunch-cake.jpg', best: 1, rating: 4.8, rcount: 134, flavours: ['Hazelnut Praline', 'Milk Chocolate', 'Nutella'], short: 'Roasted Piedmont hazelnuts folded into velvety milk chocolate praline cream.' },
  { cat: 'black-forest-cakes', name: 'Classic German Black Forest Cake', type: 'cake', price: 699, disc: 599, img: 'classic-black-forest-cake.jpg', best: 1, offer: 1, rating: 4.8, rcount: 186, flavours: ['Classic Cherry', 'Dark Cherry Mocha'], short: 'Rich cocoa layers soaked in cherry compote with snowy chantilly peaks.' },
  { cat: 'white-forest-cakes', name: 'Velvet White Forest Cherry Cake', type: 'cake', price: 749, disc: null, img: 'velvet-white-forest-cake.jpg', isNew: 1, rating: 4.7, rcount: 72, flavours: ['White Chocolate Cherry', 'Vanilla Cherry'], short: 'Featherlight vanilla sponge draped in Belgian white chocolate curls & cherries.' },
  { cat: 'red-velvet-cakes', name: 'Signature Cream Cheese Red Velvet', type: 'cake', price: 949, disc: 829, img: 'signature-red-velvet-cake.jpg', best: 1, feat: 1, rating: 4.9, rcount: 164, flavours: ['Classic Red Velvet', 'Berry Red Velvet'], short: 'Plush crimson cocoa sponge layered with tangy whipped mascarpone cheese.' },
  { cat: 'red-velvet-cakes', name: 'Ruby Heart Red Velvet Cake', type: 'cake', price: 1099, disc: null, img: 'heart-red-velvet-cake.jpg', isNew: 1, rating: 4.8, rcount: 61, flavours: ['Red Velvet Raspberry', 'Classic Red Velvet'], short: 'Heart-shaped velvet indulgence crowned with tart fresh raspberries.' },
  { cat: 'butterscotch-cakes', name: 'Caramel Butterscotch Crunch Cake', type: 'cake', price: 699, disc: 599, img: 'caramel-butterscotch-crunch-cake.jpg', best: 1, offer: 1, rating: 4.8, rcount: 129, flavours: ['Salted Butterscotch', 'Praline Caramel'], short: 'Golden amber caramel drip with handcrafted nutty butterscotch crunch shards.' },
  { cat: 'strawberry-cakes', name: 'Fresh Strawberry Chantilly Cake', type: 'cake', price: 849, disc: 749, img: 'fresh-strawberry-shortcake.jpg', isNew: 1, rating: 4.9, rcount: 93, flavours: ['Fresh Strawberry', 'Strawberry Vanilla'], short: 'Airy Japanese-style sponge layered with ruby strawberries & whipped cream.' },
  { cat: 'strawberry-cakes', name: 'Pink Strawberry Mirror Drip Cake', type: 'cake', price: 999, disc: 899, img: 'pink-strawberry-drip-cake.jpg', best: 1, feat: 1, isNew: 1, rating: 4.9, rcount: 108, flavours: ['Strawberry Rose', 'Strawberry White Choco'], short: 'Signature blush drip cake finished with macarons, meringues & fresh berries.' },
  { cat: 'pineapple-cakes', name: 'Tropical Pineapple Whipped Cake', type: 'cake', price: 649, disc: 549, img: 'tropical-pineapple-cream-cake.jpg', offer: 1, rating: 4.7, rcount: 112, flavours: ['Classic Pineapple', 'Pina Colada'], short: 'Sunshine-bright caramelized pineapple rings on cloud-light vanilla sponge.' },
  { cat: 'photo-cakes', name: 'Floral Edible Photo Frame Cake', type: 'cake', price: 1099, disc: null, img: 'custom-photo-frame-cake.jpg', rating: 4.8, rcount: 78, flavours: ['Vanilla', 'Chocolate Truffle', 'Butterscotch', 'Red Velvet'], short: 'Upload your favourite moment framed inside delicate pastel buttercream blooms.' },
  { cat: 'designer-cakes', name: 'Blush Orchid Designer Cake', type: 'cake', price: 1699, disc: 1499, img: 'blush-orchid-designer-cake.jpg', feat: 1, isNew: 1, rating: 5.0, rcount: 46, flavours: ['Belgian Chocolate', 'Raspberry Vanilla', 'Pistachio Rose'], short: 'Tall palette-knife textured couture cake cascading with fresh blush orchids.' },
  { cat: 'designer-cakes', name: 'Gilded Macaron Crown Cake', type: 'cake', price: 1499, disc: null, img: 'gilded-macaron-crown-cake.jpg', feat: 1, rating: 4.9, rcount: 67, flavours: ['Strawberry Champagne', 'Salted Caramel', 'Vanilla Bean'], short: 'Cream patisserie centerpiece topped with French macarons & 24k gold flakes.' },
  { cat: 'theme-cakes', name: 'Pastel Unicorn Fantasy Cake', type: 'cake', price: 1599, disc: 1399, img: 'pastel-unicorn-theme-cake.jpg', best: 1, offer: 1, rating: 4.9, rcount: 89, flavours: ['Vanilla Funfetti', 'Strawberry', 'Chocolate'], short: 'Whimsical golden-horn unicorn cake with pastel lilac, pink & buttercream mane.' },
  { cat: 'theme-cakes', name: 'Bear & Cloud Baby Shower Cake', type: 'cake', price: 1449, disc: null, img: 'teddy-cloud-theme-cake.jpg', isNew: 1, rating: 4.9, rcount: 52, flavours: ['Vanilla', 'Blueberry', 'Belgian Chocolate'], short: 'Dreamy baby-blue cloud cake featuring a handcrafted fondant teddy & meringue clouds.' },
  { cat: 'eggless-cakes', name: 'Eggless Royal Rasmalai Cake', type: 'cake', price: 999, disc: 899, img: 'eggless-rasmalai-fusion-cake.jpg', best: 1, feat: 1, eggOnly: 1, rating: 5.0, rcount: 174, flavours: ['Saffron Rasmalai', 'Rose Cardamom'], short: '100% eggless fusion masterpiece soaked in saffron-cardamom milk with pistachios.' },
  { cat: 'eggless-cakes', name: 'Eggless Mango Passion Cream Cake', type: 'cake', price: 899, disc: 799, img: 'eggless-mango-passion-cake.jpg', isNew: 1, eggOnly: 1, offer: 1, rating: 4.8, rcount: 95, flavours: ['Alphonso Mango', 'Mango Passionfruit'], short: 'Pure vegetarian Alphonso mango celebration cake crowned with silky golden glaze.' },
  { cat: 'fruit-cakes', name: 'Artisan Exotic Fresh Fruit Cake', type: 'cake', price: 899, disc: null, img: 'artisan-exotic-fruit-cake.jpg', rating: 4.8, rcount: 103, flavours: ['Vanilla Fruit', 'Orange Blossom'], short: 'Lavishly dressed in fresh kiwi, plump berries, orange segments & grapes.' },
  { cat: 'fruit-cakes', name: 'Blueberry Compote Cream Gateau', type: 'cake', price: 949, disc: 849, img: 'blueberry-compote-gateau.jpg', isNew: 1, rating: 4.9, rcount: 68, flavours: ['Wild Blueberry', 'Lemon Blueberry'], short: 'Swirls of house-simmered violet blueberry compote folded with chantilly cream.' },
  { cat: 'eggless-cakes', name: 'Lotus Biscoff Caramel Cake', type: 'cake', price: 1149, disc: 999, img: 'biscoff-lotus-cream-cake.jpg', best: 1, offer: 1, eggOnly: 1, rating: 4.9, rcount: 151, flavours: ['Lotus Biscoff', 'Caramel Spice'], short: 'Warm spiced caramelized biscuit drip layered with whipped cookie-butter cream.' },

  // 18 Desserts
  { cat: 'cupcakes', name: 'Strawberry Swirl Cupcakes', type: 'dessert', price: 249, disc: 199, img: 'strawberry-swirl-cupcakes.jpg', best: 1, feat: 1, offer: 1, rating: 4.9, rcount: 118, flavours: ['Strawberry Vanilla', 'Rose Vanilla'], short: 'Fluffy vanilla bean cupcakes topped with pastel pink strawberry frosting swirls.' },
  { cat: 'cupcakes', name: 'Salted Caramel Choco Cupcakes', type: 'dessert', price: 269, disc: null, img: 'salted-caramel-choco-cupcakes.jpg', isNew: 1, rating: 4.8, rcount: 74, flavours: ['Dark Choco Caramel', 'Espresso Fudge'], short: 'Moist cocoa cupcakes crowned with caramel swirl & flaky Maldon sea salt.' },
  { cat: 'brownies', name: 'Belgian Fudge Walnut Brownies', type: 'dessert', price: 299, disc: 249, img: 'fudge-walnut-brownie-box.jpg', best: 1, offer: 1, rating: 4.9, rcount: 162, flavours: ['Dark Chocolate Walnut', 'Triple Choco'], short: 'Dense, gooey crackle-top brownies studded with toasted Kashmiri walnuts.' },
  { cat: 'brownies', name: 'Nutella Swirl Crack-Top Brownies', type: 'dessert', price: 329, disc: null, img: 'nutella-swirl-brownies.jpg', isNew: 1, rating: 4.9, rcount: 91, flavours: ['Hazelnut Nutella', 'Dark Mocha'], short: 'Decadent marbled hazelnut chocolate squares baked fresh every afternoon.' },
  { cat: 'cheesecakes', name: 'Blueberry Swirl Baked Cheesecake', type: 'dessert', price: 399, disc: 349, img: 'blueberry-baked-cheesecake.jpg', best: 1, feat: 1, rating: 4.9, rcount: 136, flavours: ['Blueberry NY', 'Classic Vanilla'], short: 'Rich creamy New York baked cheesecake crowned with wild blueberry compote.' },
  { cat: 'cheesecakes', name: 'Lotus Biscoff Cream Cheesecake', type: 'dessert', price: 429, disc: null, img: 'biscoff-no-bake-cheesecake.jpg', feat: 1, eggOnly: 1, rating: 4.9, rcount: 109, flavours: ['Lotus Biscoff', 'Salted Caramel'], short: 'Velvety no-bake mascarpone cheesecake layered on spiced biscuit crumbs.' },
  { cat: 'donuts', name: 'Pastel Glazed Artisan Donuts', type: 'dessert', price: 299, disc: 249, img: 'pastel-glazed-artisan-donuts.jpg', best: 1, isNew: 1, offer: 1, rating: 4.8, rcount: 85, flavours: ['Assorted Pastel', 'Strawberry', 'Pistachio'], short: 'Pillow-soft brioche rings dipped in strawberry, vanilla, pistachio & dark glaze.' },
  { cat: 'cookies', name: 'Brown Butter Sea Salt Cookies', type: 'dessert', price: 229, disc: null, img: 'brown-butter-choco-chip-cookies.jpg', rating: 4.9, rcount: 147, flavours: ['Dark Choco Chunk', 'Double Chocolate'], short: 'Chewy caramelized brown-butter cookies loaded with molten chocolate pools.' },
  { cat: 'macarons', name: 'Parisian Pastel Macaron Gift Box', type: 'dessert', price: 449, disc: 399, img: 'parisian-pastel-macarons.jpg', best: 1, feat: 1, offer: 1, rating: 5.0, rcount: 121, flavours: ['Rose, Vanilla, Pistachio, Choco', 'Berry Mix'], short: 'Crisp almond meringue shells filled with silky ganache in pastel hues.' },
  { cat: 'pastries', name: 'Chocolate Truffle Pastry Slice', type: 'dessert', price: 159, disc: null, img: 'french-opera-pastry-slice.jpg', rating: 4.8, rcount: 168, flavours: ['Belgian Truffle', 'Opera Coffee'], short: 'Café-classic multi-layer dark chocolate truffle slice glazed to a satin sheen.' },
  { cat: 'chocolate-truffles', name: 'Assorted Artisan Truffle Box', type: 'dessert', price: 499, disc: 429, img: 'artisan-chocolate-truffle-box.jpg', feat: 1, offer: 1, rating: 4.9, rcount: 77, flavours: ['Rose, Pistachio, Dark Cocoa'], short: 'Hand-rolled ganache truffles dressed in rose petals, pistachios & gold dust.' },
  { cat: 'dessert-jars', name: 'Layered Red Velvet Dessert Jar', type: 'dessert', price: 219, disc: null, img: 'red-velvet-dessert-jar.jpg', isNew: 1, rating: 4.8, rcount: 104, flavours: ['Red Velvet Cream', 'Belgian Choco Mousse'], short: 'Gift-ready glass jar alternating crimson cake crumbs & silky cream cheese.' },
  { cat: 'muffins', name: 'Bakery Blueberry Crumble Muffins', type: 'dessert', price: 199, disc: null, img: 'double-choco-blueberry-muffins.jpg', rating: 4.7, rcount: 66, flavours: ['Wild Blueberry', 'Vanilla Choco Chip'], short: 'Tall golden morning-baked muffins crowned with crisp buttery streusel.' },
  { cat: 'tiramisu', name: 'Classic Espresso Mascarpone Tiramisu', type: 'dessert', price: 379, disc: 329, img: 'classic-mascarpone-tiramisu.jpg', best: 1, offer: 1, rating: 4.9, rcount: 112, flavours: ['Classic Espresso', 'Dark Cocoa'], short: 'Airy whipped mascarpone layered over roasted espresso-soaked ladyfingers.' },
  { cat: 'waffles', name: 'Belgian Berry & Chocolate Waffle', type: 'dessert', price: 249, disc: null, img: 'belgian-strawberry-waffle.jpg', rating: 4.8, rcount: 89, flavours: ['Strawberry Nutella', 'Triple Chocolate'], short: 'Golden crisp pearl-sugar waffle drizzled in melted cocoa & fresh berries.' },
  { cat: 'puddings', name: 'Silky Dark Chocolate Mousse Pudding', type: 'dessert', price: 229, disc: null, img: 'silk-chocolate-mousse-pudding.jpg', isNew: 1, rating: 4.8, rcount: 58, flavours: ['Dark Chocolate', 'Vanilla Bean'], short: 'Whisper-light whipped dark chocolate mousse finished with chantilly peaks.' },
  { cat: 'ice-cream-desserts', name: 'Berry Sundae Ice Cream Coupe', type: 'dessert', price: 269, disc: 229, img: 'rose-pistachio-ice-cream-tub.jpg', offer: 1, rating: 4.9, rcount: 73, flavours: ['Strawberry Vanilla', 'Rose Pistachio'], short: 'Artisan scoops with berry compote, crisp wafer roll & crushed green pistachios.' },
  { cat: 'cake-pops', name: 'Pastel Dipped Cake Pops', type: 'dessert', price: 249, disc: null, img: 'pastel-sprinkle-cake-pops.jpg', isNew: 1, rating: 4.8, rcount: 64, flavours: ['Vanilla Strawberry', 'Chocolate Fudge'], short: 'Delightful bouquet of bite-sized cake truffles in blush, ivory & cocoa dip.' },
];

function slugify(str) {
  return str.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}

function seedCatalog() {
  const catInsert = db.prepare(
    'INSERT OR IGNORE INTO categories (name, slug, type, description, image_url, sort_order) VALUES (?, ?, ?, ?, ?, ?)'
  );
  for (const c of categoriesData) {
    catInsert.run(...c);
  }

  const catMap = {};
  for (const row of db.prepare('SELECT id, slug FROM categories').all()) {
    catMap[row.slug] = row.id;
  }

  const prodInsert = db.prepare(`
    INSERT OR IGNORE INTO products (
      category_id, name, slug, type, short_description, description, ingredients,
      base_price, discount_price, weight_options, flavours,
      is_eggless_available, is_eggless_only, stock, is_available,
      is_bestseller, is_featured, is_new, is_special_offer,
      rating_avg, rating_count, image_url, gallery_urls, servings_info
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, 28, 1, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const reviewInsert = db.prepare(
    'INSERT INTO reviews (product_id, customer_name, rating, comment, is_verified) VALUES (?, ?, ?, ?, 1)'
  );

  const sampleReviews = [
    ['Ananya Sharma', 5, 'Absolute perfection! Looked straight out of a Parisian patisserie and tasted even better.'],
    ['Rohan Mehta', 5, 'Fresh, soft, and not overly sweet. Everyone at the birthday party asked where it was from!'],
    ['Priya Nair', 5, 'Delivered right on time in gorgeous pastel packaging. BiteBliss never disappoints.'],
    ['Kabir Verma', 4, 'Super rich flavours and creamy texture. Easily our new go-to bakery for celebrations.'],
  ];

  let addedProducts = 0;
  for (const p of productsData) {
    const slug = slugify(p.name);
    const imgUrl = `/images/products/${p.img}`;
    const fullDesc = `${p.short} Handcrafted fresh every morning in the BiteBliss kitchen using real European butter, fine couverture chocolate, farm-fresh cream, and zero artificial preservatives. Packed in our signature blush ribbon keepsake box.`;
    const ingredients = p.type === 'cake'
      ? 'Refined organic flour, French butter, fresh dairy cream, Madagascar vanilla extract, couverture chocolate / seasonal fruit puree, natural cane sugar.'
      : 'Artisan flour, cultured butter, real Belgian cocoa, fresh dairy cream, natural fruit extracts, roasted nuts, organic vanilla bean.';

    const info = prodInsert.run(
      catMap[p.cat],
      p.name,
      slug,
      p.type,
      p.short,
      fullDesc,
      ingredients,
      p.price,
      p.disc || null,
      p.type === 'cake' ? cakeWeights : dessertWeights,
      JSON.stringify(p.flavours),
      p.eggOnly ? 1 : 0,
      p.best ? 1 : 0,
      p.feat ? 1 : 0,
      p.isNew ? 1 : 0,
      p.offer ? 1 : 0,
      p.rating,
      p.rcount,
      imgUrl,
      JSON.stringify([imgUrl]),
      p.type === 'cake' ? 'Serves 6–8 (0.5 kg) · 10–12 (1 kg) · 18–22 (2 kg)' : 'Ideal for gifting, tea-time & sweet celebrations'
    );

    if (info.changes > 0) {
      addedProducts++;
      const pid = Number(info.lastInsertRowid);
      // Seed 2 starter reviews per product
      const r1 = sampleReviews[addedProducts % sampleReviews.length];
      const r2 = sampleReviews[(addedProducts + 1) % sampleReviews.length];
      reviewInsert.run(pid, r1[0], r1[1], r1[2]);
      reviewInsert.run(pid, r2[0], r2[1], r2[2]);
    }
  }
  console.log(`Categories ready: ${categoriesData.length} | New products added: ${addedProducts} (Total: ${db.prepare('SELECT COUNT(*) AS v FROM products').get().v})`);
}

// ============ 4. SEED COUPONS ============
function seedCoupons() {
  const coupons = [
    ['BLISS20', 'Flat 20% Off First Celebration', 'Celebrate sweetly with 20% off orders above ₹799.', 'percent', 20, 799, 400, 100, '2027-12-31'],
    ['SWEET150', '₹150 Off Party Orders', 'Enjoy ₹150 instant savings on orders above ₹1,200.', 'flat', 150, 1200, 150, 200, '2027-12-31'],
    ['PINK10', '10% Off All Desserts', 'Treat yourself to cupcakes, macarons & brownies.', 'percent', 10, 399, 250, 500, '2027-12-31'],
    ['WEDDING500', '₹500 Off Grand Cakes', 'Exclusive savings on designer & wedding cakes above ₹2,999.', 'flat', 500, 2999, 500, 50, '2027-12-31'],
  ];
  const stmt = db.prepare(
    'INSERT OR IGNORE INTO coupons (code, title, description, discount_type, discount_value, min_purchase, max_discount, usage_limit, expires_at, is_active) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 1)'
  );
  for (const c of coupons) stmt.run(...c);
  console.log(`Coupons ready: ${db.prepare('SELECT COUNT(*) AS v FROM coupons').get().v}`);
}

// ============ 5. SEED SAMPLE CUSTOMERS & ORDERS FOR ANALYTICS ============
function seedSampleOrdersAndAnalytics() {
  if (db.prepare('SELECT COUNT(*) AS v FROM orders').get().v > 0) {
    console.log('Sample orders already exist; skipping analytics seed.');
    return;
  }

  const custInsert = db.prepare('INSERT OR IGNORE INTO customers (name, mobile, email) VALUES (?, ?, ?)');
  const sampleCustomers = [
    ['Aarav Kapoor', '9820112233', 'aarav@example.com'],
    ['Meera Krishnan', '9876543210', 'meera@example.com'],
    ['Ishita Banerjee', '9911223344', 'ishita@example.com'],
    ['Vivaan Deshmukh', '9845001122', 'vivaan@example.com'],
    ['Diya Malhotra', '9810998877', 'diya@example.com'],
  ];
  for (const c of sampleCustomers) custInsert.run(...c);

  const customers = db.prepare('SELECT * FROM customers').all();
  const products = db.prepare('SELECT * FROM products').all();

  const statuses = ['Delivered', 'Delivered', 'Delivered', 'Out for Delivery', 'Preparing', 'Confirmed', 'Pending', 'Cancelled'];
  const monthsAgo = [5, 4, 3, 2, 1, 0];

  const orderInsert = db.prepare(`
    INSERT INTO orders (
      order_number, customer_id, customer_name, customer_mobile, customer_email,
      address_line, landmark, city, pincode, delivery_date, delivery_time,
      subtotal, coupon_code, discount_amount, delivery_fee, total_amount,
      payment_method, payment_status, order_status, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const itemInsert = db.prepare(`
    INSERT INTO order_items (
      order_id, product_id, product_name, product_image, weight, flavour, egg_type, quantity, unit_price, line_total
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const histInsert = db.prepare('INSERT INTO order_status_history (order_id, status, note, created_at) VALUES (?, ?, ?, ?)');

  let orderCounter = 1001;
  for (const m of monthsAgo) {
    const countThisMonth = m === 0 ? 5 : 3;
    for (let i = 0; i < countThisMonth; i++) {
      const cust = customers[(orderCounter + i) % customers.length];
      const p1 = products[(orderCounter * 3 + i) % products.length];
      const p2 = products[(orderCounter * 5 + i + 2) % products.length];
      const d = new Date();
      d.setMonth(d.getMonth() - m);
      d.setDate(Math.max(1, Math.min(26, 4 + i * 4)));
      const createdAt = d.toISOString().slice(0, 19).replace('T', ' ');
      const delivDate = d.toISOString().slice(0, 10);

      const status = m === 0 ? statuses[i % statuses.length] : i === 2 && m === 3 ? 'Cancelled' : 'Delivered';
      const method = i % 2 === 0 ? 'RAZORPAY' : 'COD';
      const payStatus = method === 'RAZORPAY' || status === 'Delivered' ? 'paid' : 'pending';

      const u1 = Number(p1.discount_price || p1.base_price);
      const u2 = Number(p2.discount_price || p2.base_price);
      const subtotal = u1 + u2;
      const discount = subtotal > 1200 ? 150 : 0;
      const deliveryFee = subtotal - discount >= 999 ? 0 : 49;
      const total = subtotal - discount + deliveryFee;

      const orderNumber = `BB-SEED-${orderCounter++}`;
      const info = orderInsert.run(
        orderNumber,
        cust.id,
        cust.name,
        cust.mobile,
        cust.email,
        '42 Rose Garden Residency, Bandra West',
        'Near Hill Road Café',
        'Mumbai',
        '400050',
        delivDate,
        '4:00 PM – 7:00 PM',
        subtotal,
        discount ? 'SWEET150' : null,
        discount,
        deliveryFee,
        total,
        method,
        payStatus,
        status,
        createdAt
      );
      const oid = Number(info.lastInsertRowid);
      itemInsert.run(oid, p1.id, p1.name, p1.image_url, p1.type === 'cake' ? '0.5 kg' : 'Box of 4', 'Signature', 'Eggless', 1, u1, u1);
      itemInsert.run(oid, p2.id, p2.name, p2.image_url, p2.type === 'cake' ? '1 kg' : 'Box of 6', 'Classic', 'Eggless', 1, u2, u2);
      histInsert.run(oid, 'Pending', 'Order received by BiteBliss.', createdAt);
      if (status !== 'Pending') {
        histInsert.run(oid, status, `Order updated to ${status}.`, createdAt);
      }
    }
  }

  // Sample custom cake request
  db.prepare(`
    INSERT OR IGNORE INTO custom_cake_requests (
      request_number, customer_id, customer_name, customer_mobile, customer_email,
      reference_image_url, cake_size, flavour, egg_type, theme, personalized_message, delivery_date, special_instructions, status, quoted_price
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    'BBC-DEMO1',
    customers[1].id,
    customers[1].name,
    customers[1].mobile,
    customers[1].email,
    '/images/custom-cake-banner.jpg',
    '2 kg',
    'Raspberry Vanilla Bean',
    'Eggless',
    'Blush Floral Bridal Shower',
    'Bride to Be — Meera',
    new Date(Date.now() + 7 * 86400000).toISOString().slice(0, 10),
    'Please include delicate blush sugar peonies and edible pearl accents.',
    'Pending',
    null
  );

  console.log(`Sample orders seeded: ${db.prepare('SELECT COUNT(*) AS v FROM orders').get().v}`);
}

seedAdmin();
seedCatalog();
seedCoupons();
seedSampleOrdersAndAnalytics();
console.log('\nBiteBliss database seeding complete!\n');
