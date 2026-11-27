// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical
// area; the renderer scales it to the window, so no rule below depends on the screen size.
// Distance is measured in metres; 1 m = 20 px of scrolling world.
export const FIELD = { width: 1280, height: 720, groundY: 620 };
export const PX_PER_M = 20;

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const LIVES = 3;
export const BEST_KEY = 'turkey-run.best';

export const GRAVITY = 2100;
export const JUMP_VY = -1050;

export const TURKEY = {
  sx: 320, // on-screen x when running free
  minSx: 150,
  maxSx: 950,
  width: 64,
  height: 58,
  // The drawn bird is bigger than its hitbox, so the hero reads at thumbnail size.
  // Collisions still use width/height above — this is visual only.
  visualScale: 1.25,
  moveSpeed: 340, // px/s left/right inside the band
  invulnerable: 1.5,
};

export const DASH = {
  speedMult: 2.1,
  duration: 0.35, // long enough to dash clean through a 96 px oven (124 px span)
  cooldown: 1.8, // short enough to be ready for the next oven (2.6–3.4 s apart)
  gapGain: 6, // metres the turkey pulls away
};

// metres per second the turkey runs, per stage
export const RUN_SPEED = [10, 11.5, 13];

export const STAGES = [
  { name: 'FARMYARD', sub: 'Stage 1 — the farmyard', length: 300, sky: ['#f7b267', '#e07a5f'], ground: '#7a4a26' },
  { name: 'THE BARN', sub: 'Stage 2 — the barn', length: 400, sky: ['#8d6b4a', '#5d4030'], ground: '#6b4a2f' },
  { name: 'THE KITCHEN', sub: 'Stage 3 — the kitchen', length: 500, sky: ['#c96f4a', '#8d4a3a'], ground: '#9c6644' },
];
export const STAGE_CLEAR_BONUS = 200;

export const FARMER = {
  startGap: 34, // metres behind the turkey
  chaseRate: [0.55, 1.0, 1.25], // m/s the gap closes while chasing
  hitLoss: 9, // metres lost on a hit
  searchTime: 2.5, // seconds the farmer searches while the turkey hides
  searchGain: 8, // metres gained when the search gives up
  distractTime: 3.0, // seconds a bell distracts him
  distractGain: 10,
  cornGain: 0.8, // metres gained per corn
};

export const KNIFE = {
  width: 26,
  height: 64,
  fallSpeed: 720,
  fallJitter: 160,
  interval: [1.35, 0.95, 0.85], // seconds between drops, per stage
};

export const FENCE = { width: 44, height: 52, interval: [3.0, 2.3, 1.9] };
export const OVEN = { width: 96, height: 74, flame: 130, interval: [0, 3.4, 2.6], cycle: 2.4, upTime: 0.6 };
export const COOK = { width: 70, height: 110, lungeRange: 300, swipeTime: 0.55, interval: 2.8 };
export const HAY = { width: 110, height: 74, interval: [2.2, 2.6, 0] }; // no haystacks in the kitchen

export const CORN = { size: 30, points: 10, interval: 1.9, jitter: 0.9 };
export const GOLDEN_CORN = { size: 34, points: 50, chance: 0.14 };
export const BELL = { size: 34, interval: 14 };

export const PALETTE = {
  text: '#fff8ec',
  dark: '#2b1a12',
  muted: '#d9c3a5',
  panel: 'rgba(43, 26, 18, 0.82)',
  accent: '#f2c14e',
  danger: '#e5534b',
  leaf: '#5a8f3c',
  turkey: '#a0662c',
  turkeyDark: '#7a4a1e',
  feather: ['#b5651d', '#d2691e', '#e8a33c', '#8b4513', '#cd853f'],
  wattle: '#e5534b',
  beak: '#f2a541',
  farmerShirt: '#3b6ea5',
  farmerPants: '#2e4a6b',
  farmerHat: '#d9b36c',
  cookHat: '#f5f0e6',
  corn: '#f2c94c',
  bell: '#ffd94a',
  heart: '#ff5a6e',
};

export const FONT = '"Trebuchet MS", "Segoe UI", system-ui, sans-serif';
