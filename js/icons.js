// Иконки предметов: SVG с цветом предмета, без сторонних картинок
const S = (body, c) => `<svg viewBox="0 0 48 48" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const COLORS = { biology: '#0f7d45', chemistry: '#d9601f', physics: '#2a63c9', math: '#c8363d', logic: '#d9601f', mixed: '#c8363d', science: '#0f7d45', president: '#d9601f', university: '#c8363d' };
export const TRACK_CLASS = { science: 'c-green', math: 'c-blue', president: 'c-orange', university: 'c-red' };
export const SUBJECT_NAME = { biology: 'Биология', chemistry: 'Химия', physics: 'Физика', math: 'Математика', logic: 'Логика', mixed: 'Смешанный', english: 'English' };

export const ICON = {
  biology: c => S(`<path d="M16 6c0 10 16 10 16 18s-16 8-16 18"/><path d="M32 6c0 10-16 10-16 18s16 8 16 18"/><path d="M18.5 12h11M18.5 36h11M20 20.5h8M20 27.5h8" stroke-width="2"/>`, c),
  chemistry: c => S(`<path d="M19 6h10M21 6v12L10 37a4 4 0 0 0 3.5 6h21A4 4 0 0 0 38 37L27 18V6"/><path d="M14 31h20"/><circle cx="21" cy="36" r="1.6" fill="${c}"/><circle cx="28" cy="38" r="1.2" fill="${c}"/>`, c),
  physics: c => S(`<circle cx="24" cy="24" r="3.2" fill="${c}"/><ellipse cx="24" cy="24" rx="18" ry="7"/><ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(60 24 24)"/><ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(120 24 24)"/>`, c),
  math: c => S(`<path d="M9 14h30M16 14v24M32 14c0 8-1 18 5 24"/><path d="M8 10l3-3" stroke-width="0"/>`, c),
  logic: c => S(`<rect x="7" y="7" width="14" height="14" rx="3"/><circle cx="34" cy="14" r="7"/><path d="M14 41l7-12 7 12z"/><path d="M34 29v12M28 35h12"/>`, c),
  mixed: c => S(`<path d="M4 18L24 9l20 9-20 9z"/><path d="M12 22v10c0 3 5.5 6 12 6s12-3 12-6V22"/><path d="M44 18v12"/>`, c),
  president: c => S(`<path d="M24 5l5.6 11.4 12.6 1.8-9.1 8.9 2.1 12.5L24 33.7l-11.2 5.9 2.1-12.5-9.1-8.9 12.6-1.8z"/>`, c),
  university: c => S(`<path d="M4 18L24 9l20 9-20 9z"/><path d="M12 22v10c0 3 5.5 6 12 6s12-3 12-6V22"/><path d="M44 18v12"/>`, c),
  science: c => S(`<circle cx="24" cy="24" r="3.2" fill="${c}"/><ellipse cx="24" cy="24" rx="18" ry="7"/><ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(60 24 24)"/><ellipse cx="24" cy="24" rx="18" ry="7" transform="rotate(120 24 24)"/>`, c),
  empty: c => S(`<rect x="8" y="10" width="32" height="28" rx="5"/><path d="M8 18h32M16 26h16M16 31h10"/>`, c)
};
export const icon = (key, color) => (ICON[key] || ICON.empty)(color || COLORS[key] || '#6b625a');
