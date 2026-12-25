const paths = {
  home: 'M3 10 12 3l9 7v10h-6v-6H9v6H3z',
  pin: 'M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0z M15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0z',
  bed: 'M3 18V6m18 12v-7a3 3 0 0 0-3-3h-6v7 M3 15h18 M5 9h4v4H5z',
  bath: 'M3 12h18v2a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6z M6 12V5a2 2 0 0 1 4 0 M7 20v2m10-2v2',
  heart: 'M20.8 5.8a5.5 5.5 0 0 0-7.8 0l-1 1-1-1a5.5 5.5 0 0 0-7.8 7.8L12 22l8.8-8.4a5.5 5.5 0 0 0 0-7.8z',
  search: 'M17 10a7 7 0 1 1-14 0 7 7 0 0 1 14 0z M15 15l6 6',
  external: 'M13 4h7v7m0-7L10 14 M10 5H5v15h15v-5',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2',
  moon: 'M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11z',
  building: 'M4 21V4h12v17m0-12h4v12M2 21h20M8 8h4m-4 4h4m-4 4h4',
  map: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z M9 3v15m6-12v15',
  refresh: 'M20 8a8 8 0 0 0-14-3L3 8m0-5v5h5m-4 8a8 8 0 0 0 14 3l3-3m0 5v-5h-5',
  chat: 'M21 4H3v13h5l4 4 4-4h5z',
  menu: 'M3 6h18M3 12h18M3 18h18',
  close: 'M5 5l14 14M19 5 5 19',
  image: 'M3 4h18v16H3z M3 16l5-5 4 4 3-3 6 6 M16 8h.01',
  arrow: 'M4 12h16m-6-6 6 6-6 6',
  filter: 'M3 5h18l-7 8v6l-4 2v-8z',
  chart: 'M3 21h18M6 17v-5m6 5V5m6 12V9',
} as const;
export type IconName = keyof typeof paths;
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]} /></svg>;
}
