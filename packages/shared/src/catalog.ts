import finishes from './finishes.json' with { type: 'json' };
import type { Category, Finish, Product, ProductView, Shot } from './types.ts';

// Specifications come from the pages listed in each product's `sources`.
// Prices are published US list prices; for phones sold only in China they are converted from yuan.
// They are the starting point for the shop, not a commitment: edit here, or in Admin once the API runs.

const usb = (v: string): [string, string] => ['Connector', v];
const APPLE_KIT = ['airpods-pro-3', 'apple-magsafe-charger', 'apple-40w-adapter', 'apple-usb-c-cable'];
const CHINA = 'China-market model. Check that its network bands and app services suit you before ordering.';

const PRODUCTS: Product[] = [
  {
    id: 'iphone-18-pro', brand: 'Apple', name: 'iPhone 18 Pro', category: 'phones', released: '2026-09',
    line: 'A camera with a real aperture, in an aluminium body.',
    description: 'The main camera opens to f/1.48 for low light and closes to f/4 when you want more in focus. Behind it are a 4x telephoto, an ultra-wide, and the A20 Pro chip.',
    optionName: 'Storage',
    options: [{ id: '256', label: '256 GB', price: 119900 }, { id: '512', label: '512 GB', price: 139900 }, { id: '1tb', label: '1 TB', price: 179900 }, { id: '2tb', label: '2 TB', price: 239900 }],
    facts: { screen: 6.3, hz: 120, weight: 211, water: 'IP68' },
    specs: [
      ['Display', [['Size', '6.3 in OLED'], ['Resolution', '2622 × 1206, 460 ppi'], ['Refresh rate', 'Up to 120 Hz'], ['Peak brightness', '3000 nits outdoors']]],
      ['Cameras', [['Main', '48 MP, variable aperture f/1.48 to f/4.0'], ['Ultra-wide', '48 MP, f/2.2'], ['Telephoto', '48 MP, 4x, f/2.8']]],
      ['Performance', [['Chip', 'A20 Pro']]],
      ['Battery', [['Video playback', 'Up to 36 hours'], ['Fast charge', '50% in about 15 minutes with a 60 W adapter']]],
      ['Body', [['Dimensions', '150.0 × 71.9 × 8.75 mm'], ['Weight', '211 g'], ['Materials', 'Aluminium unibody, Ceramic Shield back'], ['Water resistance', 'IP68, 6 m for 30 minutes'], usb('USB-C')]],
    ],
    goesWith: APPLE_KIT, sources: [['Apple', 'https://support.apple.com/en-us/148590']],
  },
  {
    id: 'galaxy-s26-ultra', brand: 'Samsung', name: 'Galaxy S26 Ultra', category: 'phones', released: '2026-03',
    line: 'A 6.9-inch screen and a 200-megapixel main camera.',
    description: 'Samsung’s largest S-series phone. It has four rear cameras, a QHD+ display and a 5,000 mAh battery, in a body 7.9 mm thick.',
    optionName: 'Storage',
    options: [{ id: '256', label: '256 GB', note: '12 GB memory', price: 129999 }, { id: '512', label: '512 GB', note: '12 GB memory', price: 149999 }, { id: '1tb', label: '1 TB', note: '16 GB memory', price: 179999 }],
    facts: { screen: 6.9, hz: 120, battery: 5000, weight: 214, water: 'IP68' },
    specs: [
      ['Display', [['Size', '6.9 in Dynamic AMOLED 2X'], ['Resolution', 'QHD+'], ['Refresh rate', 'Up to 120 Hz']]],
      ['Cameras', [['Main', '200 MP'], ['Rear cameras', 'Four']]],
      ['Performance', [['Chip', 'Snapdragon 8 Elite Gen 5 for Galaxy'], ['Memory', '12 GB, or 16 GB with 1 TB']]],
      ['Battery', [['Capacity', '5000 mAh']]],
      ['Body', [['Dimensions', '163.6 × 78.1 × 7.9 mm'], ['Weight', '214 g'], ['Water resistance', 'IP68'], usb('USB-C')]],
    ],
    goesWith: ['galaxy-s26-ultra-clear-case', 'galaxy-buds4-pro', 'galaxy-watch9', 'apple-usb-c-cable'],
    sources: [['Google Fi specifications', 'https://fi.google.com/about/phones/samsung-galaxy-s26-ultra-specs'], ['Samsung', 'https://www.samsung.com/uk/smartphones/galaxy-s26-ultra/specs/']],
  },
  {
    id: 'iphone-air', brand: 'Apple', name: 'iPhone Air', category: 'phones', released: '2025-09',
    line: '5.64 mm thin, with a polished titanium frame.',
    description: 'The thinnest iPhone weighs 165 g and still carries a 6.5-inch display. It has one 48-megapixel camera and the A19 Pro chip.',
    optionName: 'Storage',
    options: [{ id: '256', label: '256 GB', price: 104900 }, { id: '512', label: '512 GB', price: 124900 }, { id: '1tb', label: '1 TB', price: 164900 }],
    was: 109900,
    facts: { screen: 6.5, hz: 120, weight: 165, water: 'IP68' },
    specs: [
      ['Display', [['Size', '6.5 in OLED'], ['Resolution', '2736 × 1260, 460 ppi'], ['Refresh rate', 'Up to 120 Hz'], ['Peak brightness', '3000 nits outdoors']]],
      ['Cameras', [['Main', '48 MP, f/1.6, with 2x crop'], ['Front', '18 MP Center Stage, f/1.9']]],
      ['Performance', [['Chip', 'A19 Pro']]],
      ['Body', [['Dimensions', '156.2 × 74.7 × 5.64 mm'], ['Weight', '165 g'], ['Materials', 'Titanium frame, Ceramic Shield back'], ['Water resistance', 'IP68, 6 m for 30 minutes'], usb('USB-C')]],
    ],
    goesWith: APPLE_KIT, sources: [['Apple', 'https://www.apple.com/iphone-air/specs/']],
  },
  {
    id: 'pixel-11-pro', brand: 'Google', name: 'Pixel 11 Pro', category: 'phones', released: '2026-08',
    line: 'Three pro cameras in a compact body.',
    description: 'A 6.3-inch phone with the same three cameras as the larger Pro XL, including a 5x telephoto. It runs on Tensor G6 and charges wirelessly at up to 25 W.',
    optionName: 'Storage',
    options: [{ id: '256', label: '256 GB', note: '12 GB memory', price: 109900 }, { id: '512', label: '512 GB', note: '16 GB memory', price: 121900 }, { id: '1tb', label: '1 TB', note: '16 GB memory', price: 149900 }],
    facts: { screen: 6.3, hz: 120, battery: 4850, weight: 204, water: 'IP68' },
    specs: [
      ['Display', [['Size', '6.3 in Super Actua'], ['Refresh rate', '1 to 120 Hz']]],
      ['Cameras', [['Main', '50 MP'], ['Ultra-wide', '48 MP with macro focus'], ['Telephoto', '48 MP, 5x'], ['Front', '42 MP']]],
      ['Performance', [['Chip', 'Google Tensor G6'], ['Memory', '12 GB, or 16 GB from 512 GB']]],
      ['Battery', [['Capacity', '4850 mAh'], ['Wired', '55% in about 30 minutes'], ['Wireless', 'Qi2.2, up to 25 W']]],
      ['Body', [['Dimensions', '152.7 × 71.9 × 8.4 mm'], ['Weight', '204 g'], ['Materials', 'Aluminium frame, Gorilla Glass Victus 2 back'], ['Water resistance', 'IP68'], usb('USB-C')]],
    ],
    goesWith: ['apple-usb-c-cable', 'apple-40w-adapter', 'galaxy-buds4-pro'],
    sources: [['Google Store', 'https://store.google.com/us/product/pixel_11_pro_specs'], ['TechRadar review', 'https://techradar.com/phones/google-pixel-phones/google-pixel-11-pro-review']],
  },
  {
    id: 'iphone-17', brand: 'Apple', name: 'iPhone 17', category: 'phones', released: '2025-09',
    line: 'The everyday iPhone, with a 120 Hz display.',
    description: 'Two 48-megapixel cameras, the A19 chip and an always-on display that refreshes at up to 120 Hz. It comes in five colours.',
    optionName: 'Storage',
    options: [{ id: '256', label: '256 GB', price: 92900 }, { id: '512', label: '512 GB', price: 112900 }],
    facts: { screen: 6.3, hz: 120, weight: 177, water: 'IP68' },
    specs: [
      ['Display', [['Size', '6.3 in OLED'], ['Resolution', '2622 × 1206, 460 ppi'], ['Refresh rate', 'Up to 120 Hz'], ['Peak brightness', '3000 nits outdoors']]],
      ['Cameras', [['Main', '48 MP, f/1.6, with 2x crop'], ['Ultra-wide', '48 MP, f/2.2']]],
      ['Performance', [['Chip', 'A19']]],
      ['Body', [['Dimensions', '149.6 × 71.5 × 7.95 mm'], ['Weight', '177 g'], ['Materials', 'Aluminium frame, colour-infused glass back'], ['Water resistance', 'IP68, 6 m for 30 minutes'], usb('USB-C')]],
    ],
    goesWith: ['iphone-17-silicone-case', ...APPLE_KIT], sources: [['Apple', 'https://www.apple.com/iphone-17/specs/']],
  },
  {
    id: 'oneplus-15', brand: 'OnePlus', name: 'OnePlus 15', category: 'phones', released: '2025-11',
    line: 'A 7,300 mAh battery in an 8.1 mm phone.',
    description: 'One of the largest batteries in any flagship, with fast wired and wireless charging. The three rear cameras are all 50 megapixels.',
    optionName: 'Storage',
    options: [{ id: '256', label: '256 GB', note: '12 GB memory', price: 84999 }, { id: '512', label: '512 GB', note: '16 GB memory', price: 94999 }],
    was: 89999,
    facts: { screen: 6.78, hz: 165, battery: 7300, weight: 211, water: 'IP68 / IP69' },
    specs: [
      ['Display', [['Size', '6.78 in AMOLED'], ['Refresh rate', 'Up to 165 Hz']]],
      ['Cameras', [['Main', '50 MP'], ['Ultra-wide', '50 MP'], ['Telephoto', '50 MP']]],
      ['Performance', [['Chip', 'Snapdragon 8 Elite Gen 5'], ['Memory', '12 GB, or 16 GB with 512 GB']]],
      ['Battery', [['Capacity', '7300 mAh'], ['Wired', '80 W SUPERVOOC']]],
      ['Body', [['Dimensions', '161.4 × 76.7 × 8.1 mm'], ['Weight', '211 g, 215 g in some colours'], ['Water resistance', 'IP68 / IP69'], usb('USB-C')]],
    ],
    goesWith: ['apple-usb-c-cable', 'galaxy-buds4-pro', 'galaxy-watch9'],
    sources: [['GSMArena', 'https://www.gsmarena.com/oneplus_15_5g-14206.php'], ['Android Central', 'https://www.androidcentral.com/phones/oneplus/the-new-oneplus-15-launches-in-china']],
  },
  {
    id: 'galaxy-s26', brand: 'Samsung', name: 'Galaxy S26', category: 'phones', released: '2026-03',
    line: 'A flagship that fits one hand.',
    description: 'At 7.2 mm and 167 g, this is the light way into the S26 family. It has a 6.3-inch display and three rear cameras.',
    optionName: 'Storage',
    options: [{ id: '256', label: '256 GB', price: 89999 }, { id: '512', label: '512 GB', price: 109999 }],
    facts: { screen: 6.3, hz: 120, battery: 4300, weight: 167, water: 'IP68' },
    specs: [
      ['Display', [['Size', '6.3 in Dynamic AMOLED 2X'], ['Refresh rate', 'Up to 120 Hz']]],
      ['Cameras', [['Rear cameras', 'Three']]],
      ['Battery', [['Capacity', '4300 mAh']]],
      ['Body', [['Dimensions', '149.6 × 71.7 × 7.2 mm'], ['Weight', '167 g'], ['Water resistance', 'IP68'], usb('USB-C')]],
    ],
    goesWith: ['galaxy-buds4-pro', 'galaxy-watch9', 'apple-usb-c-cable'],
    sources: [['Samsung', 'https://www.samsung.com/uk/smartphones/galaxy-s26/specs/'], ['Samsung US Newsroom', 'https://news.samsung.com/us/samsung-galaxy-s26-series-and-galaxy-buds4-series-now-available-worldwide']],
  },
  {
    id: 'huawei-mate-90-air', brand: 'Huawei', name: 'Mate 90 Air', category: 'phones', released: '2026-11',
    line: 'A 7-inch display in a 6.6 mm body.',
    description: 'A very large, very thin phone with a finely ribbed back and a round camera housing. The battery holds 6,500 mAh.',
    optionName: 'Storage',
    options: [{ id: '256', label: '256 GB', note: '12 GB memory', price: 74900 }, { id: '512', label: '512 GB', note: '12 GB memory', price: 89900 }],
    facts: { screen: 7.0, hz: 120, battery: 6500, weight: 208, water: 'IP68' },
    specs: [
      ['Display', [['Size', '7.0 in OLED'], ['Resolution', '2760 × 1320, 437 ppi'], ['Refresh rate', '120 Hz']]],
      ['Cameras', [['Main', '50 MP'], ['Telephoto', '12 MP'], ['Ultra-wide', '8 MP'], ['Front', '10.7 MP']]],
      ['Performance', [['Chip', 'Kirin 9020'], ['Memory', '12 GB'], ['System', 'HarmonyOS']]],
      ['Battery', [['Capacity', '6500 mAh'], ['Wired', '66 W']]],
      ['Body', [['Dimensions', '165 × 81.4 × 6.6 mm'], ['Weight', '208 g'], ['Water resistance', 'IP68'], usb('USB-C')]],
    ],
    notice: CHINA, goesWith: ['apple-usb-c-cable', 'galaxy-buds4-pro'],
    sources: [['Notebookcheck', 'https://www.notebookcheck.net/Huawei-Mate-90-Air-Reviews-and-Specs.1484133.0.html']],
  },
  {
    id: 'honor-700', brand: 'Honor', name: 'Honor 700', category: 'phones', released: '2026-11',
    line: 'A second screen on the back, and 9,000 mAh inside.',
    description: 'The rear display lets you frame a portrait with the 200-megapixel main camera, and shows the time and notifications when the phone is face down.',
    optionName: 'Storage',
    options: [{ id: '256', label: '256 GB', note: '12 GB memory', price: 55900 }, { id: '512', label: '512 GB', note: '12 GB memory', price: 59900 }],
    facts: { screen: 6.57, hz: 120, battery: 9000, weight: 211, water: 'IP68 / IP69' },
    specs: [
      ['Display', [['Size', '6.57 in OLED'], ['Resolution', '2728 × 1264, 458 ppi'], ['Refresh rate', '120 Hz'], ['Rear display', 'Yes, interactive']]],
      ['Cameras', [['Main', '200 MP, stabilised'], ['Telephoto', '50 MP periscope'], ['Ultra-wide', '12 MP'], ['Front', '50 MP']]],
      ['Performance', [['Chip', 'Snapdragon 8s Gen 4'], ['System', 'MagicOS 11']]],
      ['Battery', [['Capacity', '9000 mAh'], ['Wired', '80 W'], ['Reverse wired', '27 W']]],
      ['Body', [['Dimensions', '156 × 74.7 × 7.96 mm'], ['Weight', '211 g'], ['Water resistance', 'IP68 / IP69'], usb('USB-C')]],
    ],
    notice: CHINA, goesWith: ['apple-usb-c-cable', 'galaxy-buds4-pro'],
    sources: [['Nokiamob', 'https://nokiamob.net/2026/11/23/honor-700-series-launches-with-rear-displays-200mp-cameras-and-huge-batteries/'], ['GSMchoice', 'https://www.gsmchoice.com/en/catalogue/honor/700/']],
  },
  {
    id: 'huawei-osta-o1-pro', brand: 'Huawei', name: 'Osta O1 Pro', category: 'phones', released: '2026-11',
    line: 'Short and wide, like a pocket notebook.',
    description: 'A 5:3 display makes this phone wider and shorter than anything else here, which suits reading and typing. Main camera: 200 megapixels.',
    optionName: 'Storage',
    options: [{ id: '512', label: '512 GB', note: '16 GB memory', price: 109900 }, { id: '1tb', label: '1 TB', note: '16 GB memory', price: 131900 }],
    facts: { screen: 6.39, hz: 120, battery: 7000, weight: 200 },
    specs: [
      ['Display', [['Size', '6.39 in OLED, 5:3'], ['Resolution', '2232 × 1320, 406 ppi'], ['Refresh rate', '120 Hz']]],
      ['Cameras', [['Main', '200 MP, f/1.8'], ['Telephoto', '50 MP, 3.7x, f/2.6'], ['Front', '50 MP, f/2.4']]],
      ['Performance', [['Chip', 'Kirin 9030S'], ['Memory', '16 GB'], ['System', 'HarmonyOS 7']]],
      ['Battery', [['Capacity', '7000 mAh'], ['Wired', '66 W'], ['Wireless', '50 W']]],
      ['Body', [['Dimensions', '144.1 × 87 × 6.7 mm'], ['Weight', '200 g'], usb('USB-C')]],
    ],
    notice: CHINA, goesWith: ['apple-usb-c-cable', 'galaxy-buds4-pro'],
    sources: [['Notebookcheck', 'https://www.notebookcheck.net/Huawei-Osta-O1-Pro-Reviews-and-Specs.1484297.0.html'], ['Gizmochina', 'https://gizmochina.com/2026/11/20/huawei-osta-o1-pro-launches-specs-price/']],
  },
  {
    id: 'honor-choice-t20', brand: 'Honor', name: 'Choice T20', category: 'phones', released: '2026-10',
    line: 'A big battery and a headphone jack, for less.',
    description: 'A simple, inexpensive phone with a 7,000 mAh battery. It has a single 13-megapixel rear camera; the other two rings on the back are decorative.',
    optionName: 'Storage',
    options: [{ id: '64', label: '64 GB', note: '4 GB memory', price: 13900 }],
    facts: { screen: 6.78, hz: 90, battery: 7000, weight: 213 },
    specs: [
      ['Display', [['Size', '6.78 in IPS LCD'], ['Resolution', '1576 × 720, 256 ppi'], ['Refresh rate', '90 Hz'], ['Peak brightness', '600 nits']]],
      ['Cameras', [['Rear', '13 MP, single camera'], ['Front', '5 MP']]],
      ['Performance', [['Chip', 'Unisoc T615'], ['Memory', '4 GB'], ['System', 'Android 16']]],
      ['Battery', [['Capacity', '7000 mAh'], ['Wired', '15 W']]],
      ['Body', [['Dimensions', '168.3 × 78.3 × 8.8 mm'], ['Weight', '213 g'], usb('USB-C, 3.5 mm headphone jack')]],
    ],
    goesWith: ['apple-usb-c-cable', 'apple-40w-adapter'],
    sources: [['TechNave', 'https://technave.com/gadget/Honor-Choice-T20-Price-in-Malaysia-Spec-47861.html'], ['TechSpecs', 'https://www.techspecs.info/honor-choice-t20/']],
  },
  {
    id: 'ipad-pro-11', brand: 'Apple', name: 'iPad Pro 11-inch', category: 'tablets', released: '2025-10',
    line: 'M5 power behind a tandem OLED display.',
    description: 'A 5.3 mm tablet for drawing, editing and everything in between. Works with Apple Pencil Pro and Apple Pencil (USB-C), sold separately.',
    optionName: 'Storage',
    options: [{ id: '256', label: '256 GB', note: '12 GB memory', price: 119900 }],
    facts: { screen: 11, hz: 120, weight: 444 },
    specs: [
      ['Display', [['Size', '11 in Ultra Retina XDR, tandem OLED'], ['Resolution', '2420 × 1668, 264 ppi'], ['Refresh rate', '10 to 120 Hz'], ['Brightness', '1000 nits, 1600 nits peak HDR']]],
      ['Cameras', [['Rear', '12 MP, f/1.8']]],
      ['Performance', [['Chip', 'M5, 9-core CPU'], ['Memory', '12 GB']]],
      ['Body', [['Dimensions', '249.7 × 177.5 × 5.3 mm'], ['Weight', '444 g'], usb('Thunderbolt / USB 4')]],
    ],
    goesWith: ['airpods-pro-3', 'apple-usb-c-cable', 'apple-40w-adapter'], sources: [['Apple', 'https://www.apple.com/ipad-pro/specs/']],
  },
  {
    id: 'galaxy-tab-s12-plus', brand: 'Samsung', name: 'Galaxy Tab S12+', category: 'tablets', released: '2026-10',
    line: 'A 12.6-inch AMOLED canvas.',
    description: 'A large, bright tablet for notes and film, 5.3 mm thick, with an S Pen for writing on screen.',
    optionName: 'Storage',
    options: [{ id: '256', label: '256 GB', price: 119999 }],
    facts: { screen: 12.6, hz: 120, battery: 10600, weight: 553, water: 'IP68' },
    specs: [
      ['Display', [['Size', '12.6 in Dynamic AMOLED 2X'], ['Resolution', '2800 × 1752'], ['Refresh rate', '120 Hz'], ['Peak brightness', '1600 nits']]],
      ['Performance', [['Chip', 'MediaTek Dimensity 9500'], ['System', 'Android 17, One UI 9']]],
      ['Battery', [['Capacity', '10,600 mAh'], ['Wired', '45 W']]],
      ['Body', [['Dimensions', '289.5 × 187.8 × 5.3 mm'], ['Weight', '553 g'], ['Water resistance', 'IP68'], usb('USB-C')]],
    ],
    goesWith: ['galaxy-buds4-pro', 'apple-usb-c-cable'],
    sources: [['Samsung', 'https://www.samsung.com/in/tablets/galaxy-tab-s/galaxy-tab-s12-plus-5g-gray-256gb-sm-x846bzaainu/'], ['Android Authority', 'https://androidauthority.com/samsung-galaxy-tab-s12-launch-3716488']],
  },
  {
    id: 'apple-watch-series-12', brand: 'Apple', name: 'Apple Watch Series 12', category: 'watches', released: '2026-09',
    line: 'New health sensors, and a full day on one charge.',
    description: 'An always-on display up to 2,000 nits, a second-generation electrical heart sensor and up to 24 hours of normal use. Shown in aluminium with a sport band.',
    optionName: 'Case size',
    options: [{ id: '42', label: '42 mm', note: 'GPS, 130–200 mm wrists', price: 39900 }, { id: '46', label: '46 mm', note: 'GPS, 140–245 mm wrists', price: 44900 }],
    facts: { weight: 39.5, water: 'WR50' },
    specs: [
      ['Display', [['Type', 'Always-on LTPO3 OLED, 326 ppi'], ['Peak brightness', '2000 nits'], ['Glass', 'Ceramic Shield 2']]],
      ['Health', [['Sensors', 'ECG, optical heart rate, blood oxygen, temperature'], ['Apps', 'Readiness, Vitals, Sleep score, ECG']]],
      ['Performance', [['Chip', 'S11'], ['Storage', '64 GB']]],
      ['Battery', [['Normal use', 'Up to 24 hours'], ['Low Power Mode', 'Up to 38 hours'], ['Fast charge', '80% in about 30 minutes']]],
      ['Body', [['46 mm case', '46 × 40 × 9.7 mm, 39.5 g'], ['42 mm case', '42 × 37 × 9.7 mm, 32.2 g'], ['Water resistance', '50 m, IP6X dust']]],
    ],
    goesWith: ['airpods-pro-3', 'apple-40w-adapter'], sources: [['Apple', 'https://www.apple.com/apple-watch-series-12/specs/']],
  },
  {
    id: 'galaxy-watch9', brand: 'Samsung', name: 'Galaxy Watch9', category: 'watches', released: '2026-08',
    line: 'A round display in a soft square case.',
    description: 'Wear OS on your wrist, in a 44 mm aluminium case that weighs 34 g without its band. Pairs with Android phones.',
    optionName: 'Connection',
    options: [{ id: 'bt', label: 'Bluetooth', note: '44 mm', price: 40999 }, { id: 'lte', label: 'LTE', note: '44 mm', price: 45999 }],
    facts: { battery: 445, weight: 34, water: '5 ATM, IP68' },
    specs: [
      ['Display', [['Size', '1.47 in']]],
      ['Performance', [['Memory', '2 GB'], ['Storage', '32 GB'], ['System', 'Wear OS 7, One UI 9 Watch']]],
      ['Battery', [['Capacity', '445 mAh'], ['Full charge', 'About 90 minutes']]],
      ['Body', [['Dimensions', '46.0 × 43.7 × 8.6 mm'], ['Weight', '34 g'], ['Water resistance', '5 ATM, IP68']]],
    ],
    goesWith: ['galaxy-buds4-pro', 'galaxy-s26'],
    sources: [['Google Fi specifications', 'https://fi.google.com/about/watches/samsung-galaxy-watch9-specs'], ['Samsung US', 'https://www.samsung.com/us/watches/galaxy-watch9/buy/galaxy-watch9-44mm-graphite-bluetooth-sku-sm-l350nzkdxaa/']],
  },
  {
    id: 'airpods-pro-3', brand: 'Apple', name: 'AirPods Pro 3', category: 'earbuds', released: '2025-09',
    line: 'Noise cancelling, with heart rate from your ear.',
    description: 'Up to 8 hours of listening with Active Noise Cancellation on, and 24 hours with the case. Five sizes of tips are in the box.',
    options: [{ id: 'std', label: 'MagSafe case', price: 24900 }],
    facts: { weight: 5.55, water: 'IP57' },
    specs: [
      ['Audio', [['Noise cancelling', 'Active, with Transparency'], ['Chip', 'H2']]],
      ['Battery', [['Earbuds', 'Up to 8 hours with noise cancelling'], ['With case', 'Up to 24 hours'], ['5-minute charge', 'About 1 hour']]],
      ['Body', [['Earbud weight', '5.55 g'], ['Case', '62.2 mm wide, 43.99 g'], ['Water resistance', 'IP57, buds and case'], ['Tips', 'XXS, XS, S, M, L']]],
    ],
    goesWith: ['apple-magsafe-charger', 'apple-usb-c-cable'], sources: [['Apple', 'https://www.apple.com/airpods-pro/specs/']],
  },
  {
    id: 'galaxy-buds4-pro', brand: 'Samsung', name: 'Galaxy Buds4 Pro', category: 'earbuds', released: '2026-03',
    line: 'A metal blade stem and a clear-lid case.',
    description: 'Samsung’s top earbuds, with soft in-ear tips and controls on the flat metal stem.',
    options: [{ id: 'std', label: 'Charging case', price: 22999 }],
    was: 24999,
    facts: {},
    specs: [
      ['Battery', [['Case', '530 mAh typical']]],
      ['Body', [['Earbud', '18.1 × 19.6 × 30.9 mm'], ['Case', '51 × 51 × 28.3 mm']]],
    ],
    goesWith: ['galaxy-watch9', 'apple-usb-c-cable'], sources: [['Samsung Newsroom', 'https://news.samsung.com/uk/samsung-unveils-all-new-galaxy-buds4-series']],
  },
  {
    id: 'apple-magsafe-charger', brand: 'Apple', name: 'MagSafe Charger', category: 'chargers', released: '2024-09',
    line: 'Snaps into place and charges.',
    description: 'A magnetic puck with a woven USB-C cable. Pair it with a 35 W or higher adapter to charge iPhone 18 Pro to 50% in 30 minutes.',
    optionName: 'Cable', options: [{ id: '1m', label: '1 m', price: 3900 }, { id: '2m', label: '2 m', price: 4900 }],
    facts: {}, specs: [['Details', [['Works with', 'iPhone with MagSafe, AirPods with MagSafe case'], ['Plug', 'USB-C'], ['In the box', 'Charger. The adapter is sold separately']]]],
    fits: ['iphone-18-pro', 'iphone-air', 'iphone-17', 'airpods-pro-3'], goesWith: ['apple-40w-adapter'], sources: [['Apple', 'https://support.apple.com/en-us/148590']],
  },
  {
    id: 'apple-40w-adapter', brand: 'Apple', name: '40W Dynamic Power Adapter', category: 'chargers', released: '2025-09',
    line: 'Small, and up to 60 W when it’s needed.',
    description: 'A compact USB-C wall adapter that supplies 40 W and rises to 60 W for short periods. US plug. The cable is sold separately.',
    options: [{ id: 'us', label: 'US plug', price: 3900 }],
    facts: {}, specs: [['Details', [['Output', '40 W, 60 W maximum'], ['Port', 'USB-C'], ['Plug', 'US, folding'], ['In the box', 'Adapter only']]]],
    goesWith: ['apple-usb-c-cable', 'apple-magsafe-charger'], sources: [['Apple', 'https://www.apple.com/iphone-17/specs/']],
  },
  {
    id: 'apple-usb-c-cable', brand: 'Apple', name: 'USB-C Charge Cable', category: 'chargers', released: '2023-09',
    line: 'One metre, woven, USB-C at both ends.',
    description: 'A braided cable that charges at up to 60 W. Works with every phone and tablet in this shop.',
    options: [{ id: '1m', label: '1 m', price: 1900 }],
    facts: {}, specs: [['Details', [['Length', '1 m'], ['Power', 'Up to 60 W'], ['Ends', 'USB-C to USB-C']]]],
    goesWith: ['apple-40w-adapter'], sources: [['Apple', 'https://support.apple.com/en-us/148590']],
  },
  {
    id: 'iphone-17-silicone-case', brand: 'Apple', name: 'iPhone 17 Silicone Case', category: 'cases', released: '2025-09',
    line: 'Soft to hold, with MagSafe built in.',
    description: 'A silky silicone cover that adds grip and lines up with MagSafe chargers. Fits iPhone 17 only.',
    options: [{ id: 'std', label: 'iPhone 17', price: 4900 }],
    facts: {}, specs: [['Details', [['Fits', 'iPhone 17'], ['Material', 'Silicone'], ['MagSafe', 'Yes']]]],
    fits: ['iphone-17'], goesWith: ['iphone-17', 'apple-magsafe-charger'], sources: [['Apple', 'https://www.apple.com/iphone-17/specs/']],
  },
  {
    id: 'galaxy-s26-ultra-clear-case', brand: 'Samsung', name: 'Galaxy S26 Ultra Clear Magnet Case', category: 'cases', released: '2026-03',
    line: 'Keeps the colour on show.',
    description: 'A transparent cover with a built-in magnet ring for magnetic chargers and stands. Fits Galaxy S26 Ultra only.',
    options: [{ id: 'std', label: 'Galaxy S26 Ultra', price: 4999 }],
    facts: {}, specs: [['Details', [['Fits', 'Galaxy S26 Ultra'], ['Magnets', 'Yes'], ['Model', 'EF-CS948CTEGWW']]]],
    fits: ['galaxy-s26-ultra'], goesWith: ['galaxy-s26-ultra'], sources: [['Samsung', 'https://www.samsung.com/uk/business/mobile-accessories/galaxy-s26-ultra-clear-magnet-case-transparent-ef-cs948ctegww/']],
  },
];

const SHOTS: Record<Category, Shot[]> = {
  phones: ['pair', 'back', 'front', 'detail', 'side'], tablets: ['pair', 'back', 'front', 'detail'], watches: ['angle', 'front', 'detail'],
  earbuds: ['open', 'front', 'detail'], chargers: ['angle', 'front'], cases: ['angle', 'back', 'detail'],
};
const SHOT_EXCEPTIONS: Record<string, Shot[]> = { 'galaxy-tab-s12-plus': ['angle', 'front'], 'apple-usb-c-cable': ['angle', 'detail'] };

const colours = finishes as Record<string, Record<string, Omit<Finish, 'id'>>>;

export const products: ProductView[] = PRODUCTS.map((p) => ({
  ...p,
  finishes: Object.entries(colours[p.id]!).map(([id, f]) => ({ id, ...f })),
  shots: SHOT_EXCEPTIONS[p.id] ?? SHOTS[p.category],
  has3d: p.category === 'phones' || p.category === 'watches',
}));

const index = new Map(products.map((p) => [p.id, p]));
export const productById = (id: string) => index.get(id);

export const CATEGORIES: { id: Category; name: string; blurb: string }[] = [
  { id: 'phones', name: 'Phones', blurb: 'Eleven phones from six makers.' },
  { id: 'tablets', name: 'Tablets', blurb: 'Large OLED screens, thin bodies.' },
  { id: 'watches', name: 'Watches', blurb: 'For iPhone and for Android.' },
  { id: 'earbuds', name: 'Earbuds', blurb: 'Noise cancelling, both ways.' },
  { id: 'chargers', name: 'Chargers and cables', blurb: 'What the box leaves out.' },
  { id: 'cases', name: 'Cases', blurb: 'Fitted to one phone each.' },
];
export const BRANDS = ['Apple', 'Samsung', 'Google', 'OnePlus', 'Huawei', 'Honor'] as const;

// --- variants -------------------------------------------------------------------------
export const skuOf = (productId: string, finishId: string, optionId: string) => `${productId}.${finishId}.${optionId}`;

export function parseSku(sku: string) {
  const [pid = '', fid = '', oid = ''] = sku.split('.');
  const product = productById(pid);
  const finish = product?.finishes.find((f) => f.id === fid);
  const option = product?.options.find((o) => o.id === oid);
  return product && finish && option ? { sku, product, finish, option } : null;
}
export type Variant = NonNullable<ReturnType<typeof parseSku>>;

export const allSkus = () => products.flatMap((p) => p.finishes.flatMap((f) => p.options.map((o) => skuOf(p.id, f.id, o.id))));
