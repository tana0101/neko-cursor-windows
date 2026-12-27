/**
 * 7 Custom Cat Breeds modeled directly after the user's 7 real cats:
 * 1. 純橘貓 (Pure Orange Tabby)
 * 2. 白橘貓 (White & Orange Bicolor)
 * 3. 黑貓 (Sleek Black Cat with yellow-green eyes)
 * 4. 虎斑貓 (Classic Brown Mackerel Tabby with white throat locket)
 * 5. 黑面賓士貓 (Classic Black-Mask Tuxedo with white blaze & socks)
 * 6. 白臉賓士貓 (White-Face Bicolor Tuxedo with dark ear-backs, dark saddle & golden eyes)
 * 7. 玳瑁貓 (Rich Tortoiseshell with dark nose bridge & speckled paws)
 *
 * Works identically in Node.js (CommonJS) and Browser (window.NekoBreeds).
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.NekoBreeds = factory();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const BREEDS = [
    {
      id: 'orange',
      name: '純橘貓',
      enName: 'Pure Orange',
      tagline: '濃郁暖橘全虎斑＋金綠大眼粉鼻',
      badgeColor: '#d97626',
      accentColor: '#f29e4c',
      fluffy: false,
      palette: {
        outline: '#42200c',
        base: '#df7d2e',
        shadow: '#bf5e19',
        highlight: '#f5ad5e',
        belly: '#eda052',
        muzzle: '#f7c88b',
        paw: '#df7d2e',
        earInner: '#f0a69d',
        eye: '#c6d658',
        eyeShine: '#ffffff',
        pupil: '#1d1610',
        nose: '#ef8f96',
        tailBase: '#df7d2e',
        tailTip: '#a34912',
        patchA: '#ab4f14', // deep ginger tabby stripes
        patchB: '#c9671e',
        padColor: '#f09aa3',
        collar: '#2ec4b6',
        bell: '#ffd166'
      },
      pattern: 'orange_tabby',
      personality: {
        speedMult: 1.12,
        pounceChance: 0.65,
        bounceAmp: 1.15,
        curiousFreq: 0.45,
        sleepSpeed: 0.9
      }
    },
    {
      id: 'white_orange',
      name: '白橘貓',
      enName: 'White & Orange',
      tagline: '雪白身體小肉肚＋橘帽橘耳超撒嬌',
      badgeColor: '#e89341',
      accentColor: '#ffb366',
      fluffy: false,
      palette: {
        outline: '#3e271b',
        base: '#fffdf9',
        shadow: '#ebe2d5',
        highlight: '#ffffff',
        belly: '#ffffff',
        muzzle: '#ffffff',
        paw: '#ffffff',
        earInner: '#f4a8b0',
        eye: '#c98e32',
        eyeShine: '#ffffff',
        pupil: '#1c140e',
        nose: '#f499a9',
        tailBase: '#e38735',
        tailTip: '#fffdf9',
        patchA: '#e38735', // warm ginger cap & saddle
        patchB: '#bd601c', // subtle ginger tabby stripes on cap
        padColor: '#f7a6b6',
        collar: '#ff7096',
        bell: '#ffe066'
      },
      pattern: 'white_orange',
      personality: {
        speedMult: 1.0,
        pounceChance: 0.45,
        bounceAmp: 1.2,
        curiousFreq: 0.55,
        sleepSpeed: 1.15,
        affectionateWink: true
      }
    },
    {
      id: 'black',
      name: '黑貓',
      enName: 'Black Cat',
      tagline: '漆黑亮毛＋圓滾滾黃綠發光大眼',
      badgeColor: '#1f1c20',
      accentColor: '#c3db63',
      fluffy: false,
      palette: {
        outline: '#09080b',
        base: '#221e21',
        shadow: '#151215',
        highlight: '#3d353a',
        belly: '#262125',
        muzzle: '#292428',
        paw: '#221e21',
        earInner: '#5e4347',
        eye: '#c2db63',
        eyeShine: '#ffffff',
        pupil: '#0c0b0d',
        nose: '#3a2f32',
        tailBase: '#221e21',
        tailTip: '#161316',
        patchA: '#221e21',
        patchB: '#161316',
        padColor: '#4c3c40',
        collar: '#e63946',
        bell: '#ffd166'
      },
      pattern: 'solid_black',
      personality: {
        speedMult: 1.08,
        pounceChance: 0.5,
        bounceAmp: 1.05,
        curiousFreq: 0.5,
        sleepSpeed: 1.0
      }
    },
    {
      id: 'tabby',
      name: '虎斑貓',
      enName: 'Brown Tabby',
      tagline: '經典棕黑M字虎斑＋小白下巴領巾',
      badgeColor: '#7f623d',
      accentColor: '#b8cf65',
      fluffy: false,
      palette: {
        outline: '#211913',
        base: '#9b7b50',
        shadow: '#765b39',
        highlight: '#bfa072',
        belly: '#d6be96',
        muzzle: '#e6d4b3',
        chinWhite: '#f8f5ef',
        paw: '#9b7b50',
        earInner: '#d49d8d',
        eye: '#b5cf64',
        eyeShine: '#ffffff',
        pupil: '#15120e',
        nose: '#d67858',
        tailBase: '#9b7b50',
        tailTip: '#241c16',
        patchA: '#2a2018', // bold dark charcoal stripes
        patchB: '#594228',
        padColor: '#4d3b32',
        collar: '#3a86ff',
        bell: '#ffd166'
      },
      pattern: 'brown_tabby',
      personality: {
        speedMult: 1.14,
        pounceChance: 0.7,
        bounceAmp: 1.15,
        curiousFreq: 0.45,
        sleepSpeed: 0.9
      }
    },
    {
      id: 'tuxedo_classic',
      name: '黑面賓士貓',
      enName: 'Black-Mask Tuxedo',
      tagline: '黑臉白鼻倒V面罩＋白手套粉紅鼻',
      badgeColor: '#1f2026',
      accentColor: '#9eb872',
      fluffy: false,
      palette: {
        outline: '#0b0b0f',
        base: '#1f1e24',
        shadow: '#141318',
        highlight: '#3b3944',
        belly: '#ffffff',
        muzzle: '#ffffff',
        paw: '#ffffff',
        earInner: '#8a6970',
        eye: '#9eb872',
        eyeShine: '#ffffff',
        pupil: '#0c0c10',
        nose: '#f29eb0',
        tailBase: '#1f1e24',
        tailTip: '#ffffff',
        patchA: '#ffffff',
        patchB: '#1f1e24',
        padColor: '#f5a1b3',
        collar: '#e63946',
        bell: '#ffd166'
      },
      pattern: 'tuxedo_classic',
      personality: {
        speedMult: 1.18,
        pounceChance: 0.58,
        bounceAmp: 1.2,
        curiousFreq: 0.48,
        sleepSpeed: 0.92
      }
    },
    {
      id: 'tuxedo_white',
      name: '白臉賓士貓',
      enName: 'White-Face Tuxedo',
      tagline: '純白圓臉＋黑背黑尾＋金黃圓大眼',
      badgeColor: '#56504b',
      accentColor: '#e6be3c',
      fluffy: false,
      palette: {
        outline: '#2b2625',
        base: '#ffffff',
        shadow: '#e8e4df',
        highlight: '#ffffff',
        belly: '#ffffff',
        muzzle: '#ffffff',
        paw: '#ffffff',
        earInner: '#ebb3bd',
        eye: '#e6be3c',
        eyeShine: '#ffffff',
        pupil: '#171412',
        nose: '#ef869b',
        tailBase: '#3c3631',
        tailTip: '#26221e',
        patchA: '#423b35', // dark brownish-grey saddle & ear backs
        patchB: '#2b2622',
        padColor: '#f59eb0',
        collar: '#5299e6',
        bell: '#ffe066'
      },
      pattern: 'tuxedo_white',
      personality: {
        speedMult: 1.04,
        pounceChance: 0.42,
        bounceAmp: 1.1,
        curiousFreq: 0.68,
        sleepSpeed: 1.05
      }
    },
    {
      id: 'tortie',
      name: '玳瑁貓',
      enName: 'Tortoiseshell',
      tagline: '黑金焦糖碎花毛＋黑鼻奶油腮花爪',
      badgeColor: '#7a4b2a',
      accentColor: '#e6b83e',
      fluffy: false,
      palette: {
        outline: '#1a1514',
        base: '#2b2422',
        shadow: '#1e1918',
        highlight: '#4a3d36',
        belly: '#d9934c',
        muzzle: '#edd095', // creamy spotted whisker pads
        paw: '#e09a4a',
        earInner: '#a8746a',
        eye: '#e3b93b',
        eyeShine: '#ffffff',
        pupil: '#14110f',
        nose: '#2c2322', // distinctive dark nose bridge from photo!
        tailBase: '#332924',
        tailTip: '#1e1918',
        patchA: '#d9883b', // warm caramel orange mottling
        patchB: '#f0c575', // bright honey gold flecks
        padColor: '#d98c84',
        padDark: '#362a28', // mixed pink & black tortie beans!
        collar: '#38a3a5',
        bell: '#ffd166'
      },
      pattern: 'tortie',
      personality: {
        speedMult: 0.98,
        pounceChance: 0.4,
        bounceAmp: 0.98,
        curiousFreq: 0.62,
        sleepSpeed: 1.12
      }
    },
    {
      id: 'siamese',
      name: '暹羅貓',
      enName: 'Blue-Point Siamese',
      tagline: '煙灰藍重點色圓臉＋湛藍水亮大眼',
      badgeColor: '#6d676b',
      accentColor: '#75aef2',
      fluffy: false,
      chubby: true,
      palette: {
        outline: '#231f24',
        base: '#aba3a0',      // soft smoky dove-taupe body & cheeks from photo
        shadow: '#857d7d',
        highlight: '#cfc8c4',
        belly: '#cdc6c1',     // lighter warm misty-silver chest
        muzzle: '#544d52',    // smoky slate-charcoal point mask around nose
        paw: '#696268',       // smoky blue-grey point mittens
        earInner: '#706369',
        eye: '#6fa7eb',       // luminous sapphire-blue rimmed round eyes
        eyeShine: '#ffffff',
        pupil: '#151218',
        nose: '#262228',
        tailBase: '#5c555a',
        tailTip: '#363136',
        patchA: '#4a4348',    // dark smoky blue-charcoal points (ears, mask, paws)
        patchB: '#746c70',    // mid smoky blending tone
        padColor: '#4a4349',
        collar: '#3a86ff',
        bell: '#ffd166'
      },
      pattern: 'blue_siamese',
      personality: {
        speedMult: 1.08,
        pounceChance: 0.52,
        bounceAmp: 1.05,
        curiousFreq: 0.78,
        sleepSpeed: 0.96
      }
    },
    {
      id: 'silver_shaded',
      name: '銀漸層',
      enName: 'Silver Shaded',
      tagline: '雪白銀霧發腮圓臉＋黑眼線綠寶石眼',
      badgeColor: '#b7bcc2',
      accentColor: '#64b388',
      fluffy: false,
      chubby: true,
      palette: {
        outline: '#36383e',
        base: '#f6f5f0',      // luminous pearl-white plush base
        shadow: '#d5d8dc',
        highlight: '#ffffff',
        belly: '#ffffff',
        muzzle: '#fbfaf6',
        paw: '#ecece8',       // plush pearl-silver paws
        earInner: '#e7c3c8',
        eye: '#61ab80',       // bright emerald-green eyes with dark eyeliner
        eyeShine: '#ffffff',
        pupil: '#121514',
        nose: '#c9826d',      // classic brick-pink nose with dark rim
        tailBase: '#d8dce0',
        tailTip: '#7d828a',
        patchA: '#a3a8b0',    // delicate silver-grey tipping/shading
        patchB: '#c9cdd3',    // lighter misty silver gradient
        padColor: '#363438',  // distinctive dark charcoal toe pads from photo!
        collar: '#e63946',
        bell: '#ffd166'
      },
      pattern: 'silver_shaded',
      personality: {
        speedMult: 0.94,
        pounceChance: 0.36,
        bounceAmp: 0.95,
        curiousFreq: 0.52,
        sleepSpeed: 1.2
      }
    },
    {
      id: 'black_persian',
      name: '黑波斯貓',
      enName: 'Black Smoke Persian',
      tagline: '超蓬鬆煙燻黑長毛＋銀白雲朵大尾巴',
      badgeColor: '#3d3633',
      accentColor: '#c0c767',
      fluffy: true,
      persian: true,
      palette: {
        outline: '#161312',
        base: '#38322f',      // rich smoky charcoal-espresso longhair coat
        shadow: '#26211f',
        highlight: '#635b57', // smoky soft fluff sheen
        belly: '#dfe2e6',     // signature smoky silver-white Persian undercoat from photo!
        muzzle: '#302a28',
        paw: '#574f4b',       // fluffy dark smoky paws
        earInner: '#6b5a58',
        eye: '#b9c460',       // big round olive-gold Persian eyes
        eyeShine: '#ffffff',
        pupil: '#121010',
        nose: '#1d1919',
        tailBase: '#e3e6ea',  // huge fluffy smoky-white cloud plume tail from photo!
        tailTip: '#f4f6f8',
        patchA: '#4d4542',    // fluffy smoky outer fur layers
        patchB: '#c7ccd4',    // silvery smoke undercoat wisps
        padColor: '#3d3636',
        collar: '#c97a3d',    // leopard-warm amber collar nod to photo!
        bell: '#ffd166'
      },
      pattern: 'black_persian',
      personality: {
        speedMult: 0.88,
        pounceChance: 0.32,
        bounceAmp: 0.9,
        curiousFreq: 0.58,
        sleepSpeed: 1.28
      }
    }
  ];

  const BREED_MAP = Object.create(null);
  for (const breed of BREEDS) {
    BREED_MAP[breed.id] = breed;
  }

  function getBreed(id) {
    return BREED_MAP[id] || BREEDS[0];
  }

  return {
    BREEDS,
    BREED_MAP,
    getBreed
  };
});
