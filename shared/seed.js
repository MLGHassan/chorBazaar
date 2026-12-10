import { PHOTOS } from './seedImages.js';
import { renderCustomSvg, renderSwatchPhoto, svgDataUrl } from './customizer.js';

// sample data, all accounts use the password fairy123

export const DEMO_PASSWORD = 'fairy123';
export const DEMO_ACCOUNTS = [
  { label: 'Buyer', email: 'ayesha@chorbazaar.pk' },
  { label: 'Seller', email: 'ummi@chorbazaar.pk' },
  { label: 'Admin', email: 'admin@chorbazaar.pk' },
];

export async function seed(db, crypto) {
  if ((await db.find('users')).length) return false;
  const hash = await crypto.hash(DEMO_PASSWORD);
  const H = 3600_000, D = 24 * H, t = Date.now();
  const user = (id, o) => db.insert('users', { id, passwordHash: hash, story: '', location: '', shopName: '', createdAt: t - 40 * D, ...o });

  await user('u_admin', { name: 'Fairy Godmother', email: 'admin@chorbazaar.pk', role: 'admin', hue: 300 });
  await user('u_ayesha', { name: 'Ayesha Khan', email: 'ayesha@chorbazaar.pk', role: 'buyer', hue: 340, location: 'Karachi' });
  await user('u_zara', { name: 'Zara Malik', email: 'zara@chorbazaar.pk', role: 'buyer', hue: 200, location: 'Lahore' });
  await user('u_ummi', {
    name: 'Ummi Rahman', email: 'ummi@chorbazaar.pk', role: 'seller', hue: 330, location: 'Karachi',
    shopName: "Ummi's Hook & Loop",
    story: 'I learned to crochet from my nani on long summer afternoons in Gulshan. Every amigurumi I make starts with a little sketch and a cup of chai. I love making soft friends that feel like they were made just for you, because they were.',
  });
  await user('u_mehr', {
    name: 'Mehrunnisa Iqbal', email: 'mehr@chorbazaar.pk', role: 'seller', hue: 270, location: 'Lahore',
    shopName: 'Moonbead Studio',
    story: 'Moonbead began at my dining table with a tin of freshwater pearls and a lot of patience. I hand-wire every piece with gentle colours inspired by Mughal miniatures and the moon over the Ravi.',
  });
  await user('u_sana', {
    name: 'Sana Farooq', email: 'sana@chorbazaar.pk', role: 'seller', hue: 150, location: 'Islamabad',
    shopName: 'Fern & Flicker',
    story: 'Candles poured in small batches in the Margalla foothills, with dried flowers I collect on my morning walks. Soy wax, cotton wicks and scents that remind you of rain on warm earth.',
  });
  await user('u_hamza', {
    name: 'Hamza Ali', email: 'hamza@chorbazaar.pk', role: 'seller', hue: 30, location: 'Hyderabad',
    shopName: 'Little Lantern Art',
    story: 'Watercolour postcards, painted trinket boxes and tiny framed worlds. I paint the cities we love in softer colours than real life.',
  });
  await user('u_noor', {
    name: 'Noor Fatima', email: 'noor@chorbazaar.pk', role: 'seller', hue: 190, location: 'Karachi',
    shopName: 'Loopy Lagoon',
    story: 'Sea creatures in the squishiest velvet yarn. I started making octopuses for my little brother and now I can\'t stop. Every one gets a name before it leaves home.',
  });

  const products = [
    ['p1', 'u_ummi', 'Lavender Bunny Amigurumi', 'Crochet', 2400, 3, 5, 'A floppy-eared bunny in lavender cotton yarn with a tiny embroidered heart. About 22 cm tall, stuffed with hypoallergenic fibre. Safe eyes, perfect for babies.'],
    ['p2', 'u_ummi', 'Strawberry Bucket Hat', 'Crochet', 3200, 4, 7, 'A chunky crochet bucket hat with strawberry motifs in pink and mint. One size fits most adults. Tell me if you want different colours and I will make it to order.'],
    ['p3', 'u_ummi', 'Mushroom Cottage Coasters (set of 4)', 'Crochet', 1500, 10, 3, 'Four little toadstool coasters in cream and rose. Thick cotton that keeps your chai mug happy.'],
    ['p4', 'u_ummi', 'Cloud Baby Blanket', 'Crochet', 6800, 1, 14, 'A dreamy pale-blue blanket with puffy cloud stitches. 75 × 90 cm. Machine washable on a gentle cycle.'],
    ['p5', 'u_mehr', 'Moonstone Drop Earrings', 'Jewelry', 1850, 6, 2, 'Rainbow moonstone teardrops on gold-plated hooks. Light enough to wear all day.'],
    ['p6', 'u_mehr', 'Pearl Fairy Choker', 'Jewelry', 2900, 3, 4, 'Freshwater pearls with tiny glass leaves, hand-wired. Adjustable chain from 32 to 38 cm.'],
    ['p7', 'u_mehr', 'Name Charm Bracelet', 'Jewelry', 1600, 15, 3, 'Pastel glass beads with your name in letter beads. Add the name in the order note.'],
    ['p8', 'u_sana', 'Rain on Earth Soy Candle', 'Candles', 1700, 12, 2, 'Petrichor-scented soy candle in a frosted jar with dried lavender on top. Burns about 35 hours.'],
    ['p9', 'u_sana', 'Pressed Flower Tealight Trio', 'Candles', 1200, 8, 2, 'Three tealights decorated with pressed pansies and baby’s breath. A sweet gift.'],
    ['p10', 'u_sana', 'Fairy Moss Terrarium', 'Decor', 3800, 2, 6, 'A tiny glass world with preserved moss, a mushroom and a sleeping fox. No watering needed.'],
    ['p11', 'u_hamza', 'Karachi Sea View Watercolour', 'Art', 2200, 5, 4, 'An original A5 watercolour of Sea View at dusk in cotton-candy tones. Signed on the back.'],
    ['p12', 'u_hamza', 'Painted Trinket Box', 'Decor', 1400, 7, 5, 'A small wooden box hand-painted with clouds and stars. Keeps rings and secrets safe.'],
    ['p13', 'u_hamza', 'Custom Pet Portrait', 'Art', 4500, 20, 10, 'Send a photo of your pet and I will paint them as a tiny storybook character. A5, watercolour.'],
    ['p14', 'u_ummi', 'Pastel Granny-Square Cardigan', 'Clothing', 9500, 1, 21, 'A cropped cardigan made of patchwork granny squares in butter, lilac and mint. Made to your measurements.'],
    ['p15', 'u_ummi', 'Grey Slouchy Pom-Pom Beanie', 'Clothing', 3400, 4, 6, 'A slouchy textured beanie in soft grey acrylic with a ribbed brim and a faux-fur pom-pom. One size fits most adults.', 'beanie'],
    ['p16', 'u_ummi', 'Newborn Gift Set', 'Crochet', 5200, 3, 10, 'Chunky booties, three knot hats and a set of flower coasters with a little basket. Pick the colours in the order note.', 'babyset'],
    ['p17', 'u_sana', 'Mandrake Plant Pals (set of 3)', 'Decor', 2600, 6, 7, 'Three tiny potted plants that pop out of their pots, with sleepy faces under the leaves. No watering needed.', 'plants'],
    ['p18', 'u_ummi', 'Honey Bear with Heart', 'Crochet', 4200, 2, 9, 'A 25 cm bear in caramel cotton holding a little pink heart. Comes with a crochet flower of your choice.', 'bear'],
    ['p19', 'u_ummi', 'Pink Surprise Bundle', 'Crochet', 6500, 2, 12, 'Everything pink in one box: a bunny, a frog, a bee, a strawberry keychain, a scrunchie and a small tote. Great as a birthday gift.', 'bundle'],
    ['p20', 'u_noor', 'Curly Jellyfish Buddy', 'Crochet', 2800, 5, 5, 'A soft jellyfish with curly tentacles, about 30 cm long. Babies love grabbing the curls. Safety eyes.', 'jellyfish'],
    ['p21', 'u_noor', 'Chunky Velvet Octopus', 'Crochet', 1500, 20, 2, 'A squishy palm-sized octopus in velvet yarn. Pink, orange, blue, lilac or grey. Tell us your colour in the order note.', 'octopus'],
    ['p22', 'u_noor', 'Berry Pie Sea Turtle', 'Crochet', 3900, 3, 8, 'A sea turtle with a blueberry pie shell, lattice and all. About 28 cm from flipper to flipper.', 'turtle'],
  ];
  const ALL = ['lilac', 'rose', 'mint', 'butter', 'sky', 'peach', 'cream', 'sage', 'coral', 'cocoa', 'dove', 'plum'];
  const custom = (template, extraCost, beadStyles = []) => ({ enabled: true, template, swatches: ALL, beadStyles, extraCost });
  const BEADS = ['pearl', 'crystal', 'glass', 'matte', 'heart'];
  const CUSTOM = {
    p1: custom('bunny', 300), p2: custom('hat', 400), p14: custom('cardigan', 800),
    p5: custom('earrings', 200, ['pearl', 'crystal', 'glass']), p6: custom('necklace', 350, BEADS), p7: custom('bracelet', 0, BEADS),
  };
  let i = 0;
  for (const [id, sellerId, title, category, price, stock, leadDays, description, photo] of products) {
    await db.insert('products', { id, sellerId, title, category, price, stock, leadDays, description, images: photo ? [PHOTOS[photo]] : [], customizer: CUSTOM[id] || null, createdAt: t - (30 - i++) * D });
  }

  await db.insert('orders', {
    id: 'o1', buyerId: 'u_ayesha', sellerId: 'u_ummi', status: 'delivered', payment: 'Cash on Delivery', kind: 'shop',
    address: 'House 12, Block 5, Gulshan-e-Iqbal, Karachi', phone: '0300 1234567', note: '',
    items: [{ productId: 'p1', title: 'Lavender Bunny Amigurumi', price: 2400, qty: 1, leadDays: 5, image: '', category: 'Crochet' }],
    total: 2400, createdAt: t - 12 * D, history: [{ status: 'pending', at: t - 12 * D }, { status: 'shipped', at: t - 8 * D }, { status: 'delivered', at: t - 6 * D }],
  });
  await db.insert('orders', {
    id: 'o2', buyerId: 'u_ayesha', sellerId: 'u_mehr', status: 'shipped', payment: 'Cash on Delivery', kind: 'shop',
    address: 'House 12, Block 5, Gulshan-e-Iqbal, Karachi', phone: '0300 1234567', note: 'Gift wrap please!',
    items: [{ productId: 'p5', title: 'Moonstone Drop Earrings', price: 1850, qty: 1, leadDays: 2, image: '', category: 'Jewelry' }],
    total: 1850, createdAt: t - 3 * D, history: [{ status: 'pending', at: t - 3 * D }, { status: 'shipped', at: t - 1 * D }],
  });
  await db.insert('orders', {
    id: 'o3', buyerId: 'u_zara', sellerId: 'u_ummi', status: 'pending', payment: 'Cash on Delivery', kind: 'shop',
    address: 'Flat 4B, Gulberg III, Lahore', phone: '0321 7654321', note: '',
    items: [{ productId: 'p3', title: 'Mushroom Cottage Coasters (set of 4)', price: 1500, qty: 2, leadDays: 3, image: '', category: 'Crochet' }],
    total: 3000, createdAt: t - 5 * H, history: [{ status: 'pending', at: t - 5 * H }],
  });

  const myBunny = { body: { color: 'sky' }, ears: { color: 'rose' }, belly: { color: 'cream' }, bow: { color: 'butter' } };
  const pic = (svg) => svgDataUrl(svg);
  await db.insert('orders', {
    id: 'o4', buyerId: 'u_ayesha', sellerId: 'u_ummi', status: 'pending', payment: 'Cash on Delivery', kind: 'shop',
    address: 'House 12, Block 5, Gulshan-e-Iqbal, Karachi', phone: '0300 1234567', note: 'For my niece Inaya, she loves blue!',
    items: [{ productId: 'p1', title: 'Lavender Bunny Amigurumi', price: 2700, qty: 1, leadDays: 5, image: '', category: 'Crochet', custom: { template: 'bunny', config: myBunny } }],
    total: 2700, createdAt: t - 3 * D, history: [{ status: 'pending', at: t - 3 * D }],
    wip: [
      { id: 'w1', at: t - 2 * D - 20 * H / 3, stage: 'Yarn & materials picked', caption: 'Your yarn is here! Baby sky for the body, rose for the ears, butter for the bow.', image: pic(renderSwatchPhoto(['sky', 'rose', 'cream', 'butter'], 'w1')), hearted: true },
      { id: 'w2', at: t - 1 * D - 4 * H, stage: 'Halfway there', caption: 'Body and head are done. Ears and belly patch are next.', image: pic(renderCustomSvg('bunny', myBunny, { uid: 'w2', unmade: ['ears', 'belly', 'bow'] })), hearted: false },
      { id: 'w3', at: t - 3 * H, stage: 'Details & finishing', caption: 'Eyes, cheeks and her little butter bow are on. Packing tomorrow!', image: pic(renderCustomSvg('bunny', myBunny, { uid: 'w3' })), hearted: false },
    ],
  });
  await db.update('orders', 'o2', { wip: [{ id: 'w4', at: t - 2 * D, stage: 'Packed with love', caption: 'Wrapped in tissue with a pressed flower, as you asked.', image: pic(renderCustomSvg('earrings', { drop: { color: 'sky', style: 'glass' }, accent: { color: 'rose', style: 'pearl' }, metal: { color: 'gold' } }, { uid: 'w4' })), hearted: false }] });
  for (const o of ['o1', 'o3']) await db.update('orders', o, { wip: [] });

  await db.insert('reviews', { productId: 'p1', buyerId: 'u_ayesha', rating: 5, text: 'The softest bunny ever! My niece has not let go of it since. Packed with a handwritten note too.', createdAt: t - 5 * D });
  await db.insert('reviews', { productId: 'p5', buyerId: 'u_zara', rating: 5, text: 'They shimmer blue in the light. Absolutely magical.', createdAt: t - 9 * D });
  await db.insert('reviews', { productId: 'p8', buyerId: 'u_zara', rating: 4, text: 'Smells exactly like the first rain. Wish it was a bit bigger!', createdAt: t - 7 * D });

  await db.insert('requests', {
    id: 'r1', buyerId: 'u_ayesha', title: 'Crochet dragon in my cat’s colours',
    description: 'I would love a small crochet dragon (around 20 cm) in grey and white with green eyes, like my cat Biscuit. Little felt wings would be perfect.',
    category: 'Crochet', budget: 4000, neededInDays: 14, closesAt: t + 2 * D + 5 * H, status: 'open', images: [], acceptedBidId: null, orderId: null, createdAt: t - 1 * D,
  });
  await db.insert('requests', {
    id: 'r2', buyerId: 'u_zara', title: 'Mehndi favour candles for 40 guests',
    description: 'Mini jar candles in mint and blush, with a little tag saying "Zara & Ali". Jasmine or rose scent please.',
    category: 'Candles', budget: 16000, neededInDays: 20, closesAt: t + 18 * H, status: 'open', images: [], acceptedBidId: null, orderId: null, createdAt: t - 2 * D,
  });
  await db.insert('requests', {
    id: 'r3', buyerId: 'u_ayesha', title: 'Pearl hair pins for a nikkah',
    description: 'A set of 6 pearl and crystal hair pins in a vine design, soft gold tone.',
    category: 'Jewelry', budget: 5000, neededInDays: 10, closesAt: t + 4 * D, status: 'open', images: [], acceptedBidId: null, orderId: null, createdAt: t - 6 * H,
  });

  await db.insert('bids', { requestId: 'r1', sellerId: 'u_ummi', price: 3600, days: 9, note: 'I would love to make Biscuit-dragon! Grey cotton yarn, white belly, felt wings and safety eyes in green. I can send you progress photos.', status: 'active', createdAt: t - 20 * H });
  await db.insert('bids', { requestId: 'r1', sellerId: 'u_hamza', price: 3900, days: 12, note: 'I can make a needle-felted version with hand-painted wing details.', status: 'active', createdAt: t - 10 * H });
  await db.insert('bids', { requestId: 'r2', sellerId: 'u_sana', price: 14500, days: 15, note: 'Jasmine soy wax in 60 ml jars, mint and blush lids, printed kraft tags with your names. Free sample sent first.', status: 'active', createdAt: t - 30 * H });
  await db.insert('bids', { requestId: 'r3', sellerId: 'u_mehr', price: 4700, days: 7, note: 'Freshwater pearls with Czech crystals on gold-plated pins. Each one a little different, like a vine.', status: 'active', createdAt: t - 2 * H });
  return true;
}
