// Colour tokens, shared by CSS (mirrored in css/site.css) and canvas drawing.
const LIGHT = {
  bg: '#FAFAF8', ink: '#161616', grey: '#aaa69d', soft: '#c3c0b8', mute: '#85857f',
  // beetroot, saffron, herb, sea, borage, tomato
  accents: ['#8A2D52', '#B07010', '#55802A', '#2C6E8C', '#5B4A9B', '#D2462A'],
};
const DARK = {
  bg: '#0b0b0c', ink: '#ece9e2', grey: '#5f5b55', soft: '#45423e', mute: '#8f8c86',
  accents: ['#D27C9D', '#E0A64A', '#8DBA5C', '#6FAFCC', '#A497DD', '#F07A5C'],
};

export function palette(theme) { return theme === 'dark' ? DARK : LIGHT; }

function luminance(hex) {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(v => {
    v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function contrast(a, b) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

export function currentTheme() {
  const forced = typeof document !== 'undefined' && document.documentElement.dataset.theme;
  if (forced === 'light' || forced === 'dark') return forced;
  return typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}
