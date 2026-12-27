export interface ProductSlide {
  id: string;
  indexLabel: string;
  name: string;
  topWord: string;
  bottomWord: string;
  subtitle: string;
  volume: string;
  image: string;
  bgColor: string;
  textColor: string;
  accentColor: string;
  rotation: number;
  annotation: string;
  stickerTop: string;
  stickerBottom: string;
  priceInr: number;
  pricePaise: number;
  /** Scroll progress target (0..1) representing the center of its resting scene */
  restProgress: number;
}

export const PRODUCTS: ProductSlide[] = [
  {
    id: 'serum',
    indexLabel: '01',
    name: 'Blemish Defense Serum',
    topWord: 'Blemish',
    bottomWord: 'Defense',
    subtitle: 'Niacinamide + Salicylic Acid',
    volume: '30 ml',
    image: '/products/serum.webp',
    bgColor: '#F5E6D3',
    textColor: '#5A2F12',
    accentColor: '#C47B3B',
    rotation: -6,
    annotation: 'Clear & calm!',
    stickerTop: '100% Pure',
    stickerBottom: 'Formulated',
    priceInr: 799,
    pricePaise: 79900,
    restProgress: 0.06,
  },
  {
    id: 'cream',
    indexLabel: '02',
    name: 'Ceramide Barrier Cream',
    topWord: 'Ceramide',
    bottomWord: 'Cream',
    subtitle: 'Barrier Recovery Moisturizer',
    volume: '50 ml',
    image: '/products/cream.webp',
    bgColor: '#ECE6DA',
    textColor: '#3B3529',
    accentColor: '#A68B5B',
    rotation: 5,
    annotation: 'Pure comfort!',
    stickerTop: 'Barrier Care',
    stickerBottom: 'Derm Tested',
    priceInr: 1199,
    pricePaise: 119900,
    restProgress: 0.43,
  },
  {
    id: 'oil',
    indexLabel: '03',
    name: 'Botanical Scalp Oil',
    topWord: 'Botanical',
    bottomWord: 'Oil',
    subtitle: 'Rosemary & Essential Oils',
    volume: '100 ml',
    image: '/products/oil.webp',
    bgColor: '#DCEBDD',
    textColor: '#1B432C',
    accentColor: '#5E9370',
    rotation: -4,
    annotation: 'Rosemary ritual!',
    stickerTop: 'Cold Pressed',
    stickerBottom: 'Botanical',
    priceInr: 899,
    pricePaise: 89900,
    restProgress: 0.78,
  },
];

export const FINAL_REVEAL = {
  bgColor: '#FAF6F0',
  textColor: '#2D2620',
  accentColor: '#9C7A54',
  headline: 'WHY PICK ONE?',
  subline: 'The complete daily ritual by Dr Monalis — formulated for calm skin, resilient barriers, and nourished roots.',
  ctaLabel: 'Explore All Products',
};

/**
 * Scroll timeline landmarks (0..1):
 * 0.00 - 0.14: Serum resting scene
 * 0.14 - 0.36: Liquid drip transition -> Cream
 * 0.36 - 0.50: Cream resting scene
 * 0.50 - 0.72: Liquid drip transition -> Oil
 * 0.72 - 0.84: Oil resting scene
 * 0.84 - 1.00: Final collection fan reveal
 */
export const TIMELINE = {
  s1End: 0.14,
  t12Start: 0.14,
  t12End: 0.36,
  s2Start: 0.36,
  s2End: 0.50,
  t23Start: 0.50,
  t23End: 0.72,
  s3Start: 0.72,
  s3End: 0.84,
  revealStart: 0.84,
  revealEnd: 1.0,
} as const;
