/**
 * "Solarpunk Dawn" art direction: the world starts ashen and desaturated and
 * blooms into saturated teal/green with warm gold light. All palette + visible
 * strings live here so the game can be re-skinned from one place.
 */
export const THEME = {
  name: 'Solarpunk Dawn',
  fonts: {
    display: "'Fraunces', Georgia, 'Times New Roman', serif",
    ui: "'Outfit', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  },
  palette: {
    // UI shell — deep ink that warms over a run
    inkDeep: '#0b1622',
    ink: '#11202e',
    inkSoft: '#1b2f40',
    panel: 'rgba(18, 34, 48, 0.72)',
    panelSolid: '#12222f',
    line: 'rgba(255, 255, 255, 0.10)',
    textHi: '#f3f7f4',
    text: '#cdd9d6',
    textDim: '#8aa0a0',

    // The color story
    dead: '#5b5e63', // desaturated gray
    deadCool: '#474b54',
    teal: '#2bbf9c',
    tealBright: '#3fe0bd',
    green: '#5fcf63',
    greenDeep: '#3a9a52',
    gold: '#ffc24b',
    goldWarm: '#ff9d3c',
    sky: '#9fdbe6',

    // Resource accents
    time: '#ffd66b',
    power: '#7fc8ff',
    money: '#9be26b',
    lumens: '#ffce6b',

    // States
    danger: '#ff6b6b',
    success: '#5fcf63',
  },
  strings: {
    title: 'Restore a Dead City',
    subtitle: 'District Runs',
    tagline: 'Bring the gray back to life, one tile at a time.',
    currency: 'Lumens',
    timeLabel: 'Hours',
    powerLabel: 'Power',
    moneyLabel: 'Money',
  },
} as const;

/** Day→night sky stops as [topColor, bottomColor] keyed by time-spent ratio. */
export const SKY_STOPS: { t: number; top: string; bottom: string }[] = [
  { t: 0.0, top: '#1d3b52', bottom: '#f4c98a' }, // dawn
  { t: 0.28, top: '#3f7ea3', bottom: '#bfe3d6' }, // morning
  { t: 0.5, top: '#5fa9c4', bottom: '#eaf6ef' }, // midday
  { t: 0.72, top: '#6b6aa3', bottom: '#ffb06a' }, // dusk
  { t: 0.88, top: '#2b2c63', bottom: '#b5567a' }, // sunset
  { t: 1.0, top: '#0c1430', bottom: '#221947' }, // night
];
