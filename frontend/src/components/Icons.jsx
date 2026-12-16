import React from 'react';

// Iconos SVG estilo Lucide (trazo 2px), sin dependencias extra.
const base = {
  width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
  strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
};

const make = (paths) => function Icon({ size = 20, ...props }) {
  return <svg {...base} width={size} height={size} {...props}>{paths}</svg>;
};

export const IconTap = make(<><path d="M9 11V5a2 2 0 0 1 4 0v6" /><path d="M13 9a2 2 0 0 1 4 0v3" /><path d="M17 11a2 2 0 0 1 4 0v4a7 7 0 0 1-7 7h-1a7 7 0 0 1-5.6-2.8L4 16a2 2 0 0 1 3-2.6L9 15" /></>);
export const IconClipboard = make(<><rect x="8" y="2" width="8" height="4" rx="1" /><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" /><path d="M9 12h6M9 16h4" /></>);
export const IconChart = make(<><path d="M3 3v18h18" /><path d="M7 15l4-4 3 3 5-6" /></>);
export const IconHistory = make(<><path d="M3 12a9 9 0 1 0 3-6.7L3 8" /><path d="M3 3v5h5" /><path d="M12 7v5l3 2" /></>);
export const IconStore = make(<><path d="M3 9l1.5-5h15L21 9" /><path d="M4 9v11h16V9" /><path d="M3 9a3 3 0 0 0 6 0 3 3 0 0 0 6 0 3 3 0 0 0 6 0" /><path d="M10 20v-5h4v5" /></>);
export const IconPlus = make(<><path d="M12 5v14M5 12h14" /></>);
export const IconMinus = make(<><path d="M5 12h14" /></>);
export const IconTrash = make(<><path d="M3 6h18" /><path d="M8 6V4h8v2" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /></>);
export const IconChevron = make(<><path d="M6 9l6 6 6-6" /></>);
export const IconCoin = make(<><circle cx="12" cy="12" r="9" /><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5V8M12 16v1.5" /></>);
export const IconSandwich = make(<><path d="M3 11c0-4 4-6 9-6s9 2 9 6H3z" /><path d="M3 14h18" /><path d="M4 17h16a1 1 0 0 1-1 2H5a1 1 0 0 1-1-2z" /></>);
export const IconCup = make(<><path d="M6 3h12l-1.5 17a2 2 0 0 1-2 1.8h-5a2 2 0 0 1-2-1.8L6 3z" /><path d="M6.5 9h11" /></>);
export const IconStar = make(<><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9L12 3z" /></>);
export const IconCalendar = make(<><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></>);
export const IconCheck = make(<><path d="M20 6L9 17l-5-5" /></>);
export const IconAlert = make(<><circle cx="12" cy="12" r="9" /><path d="M12 8v4M12 16h.01" /></>);
export const IconX = make(<><path d="M18 6L6 18M6 6l12 12" /></>);
export const IconBulb = make(<><path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z" /></>);
