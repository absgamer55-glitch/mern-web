import { useEffect, useState } from 'react';
import { api, BASE } from './api.js';

// One shared copy of the active banners, refreshed at most once a minute.
let cache = null;
let cachedAt = 0;
let inflight = null;

export function loadBanners(force = false) {
  if (cache && !force && Date.now() - cachedAt < 300000) return Promise.resolve(cache);
  if (!inflight) {
    inflight = api('/products/banners')
      .then((d) => { cache = d; cachedAt = Date.now(); inflight = null; return d; })
      .catch((e) => { inflight = null; throw e; });
  }
  return inflight;
}

export function useBanners() {
  const [list, setList] = useState(cache || []);
  useEffect(() => {
    let on = true;
    loadBanners().then((d) => on && setList(d)).catch(() => {});
    return () => { on = false; };
  }, []);
  return list;
}

// The banner photo is served by its own address, so the list stays small.
export const bannerImage = (b) =>
  (b?.hasImage ? `${BASE}/products/banners/${b._id}/image?v=${new Date(b.updatedAt || 0).getTime()}` : '');

// Colours for each tone. Full class names are written out so Tailwind keeps them.
export const TONES = {
  cream: { label: 'Wine', dark: true, color: '#E0527F', bg: 'bg-gradient-to-br from-[#16060D] via-[#4A0E2E] to-[#8A1546]', em: '[&_em]:!text-[#F6D58E]' },
  plum: { label: 'Plum', dark: true, color: '#C98F86', bg: 'bg-gradient-to-br from-[#240A28] via-[#5A1D60] to-[#C58BCB]', em: '[&_em]:!text-[#E7B4EC]' },
  dark: { label: 'Dark', dark: true, color: '#E0B35A', bg: 'bg-gradient-to-br from-[#14100F] via-[#2B1E15] to-[#5C4025]', em: '[&_em]:!text-gold' },
  gold: { label: 'Bronze gold', dark: true, color: '#E0B35A', bg: 'bg-gradient-to-br from-[#140D05] via-[#4A3010] to-[#8C6220]', em: '[&_em]:!text-[#FFE3A3]' },
};

// "Winter sale *30% off*" -> the words between stars are shown in italics.
export function titleParts(text = '') {
  return String(text).split(/\*(.+?)\*/g).map((t, i) => ({ t, em: i % 2 === 1 })).filter((p) => p.t);
}

// "Ends in 3 days" for offers that finish soon (nothing for far-away dates).
export function endsLabel(b) {
  if (!b?.endsAt) return '';
  const ms = new Date(b.endsAt).getTime() - Date.now();
  if (!(ms > 0)) return '';
  const days = Math.ceil(ms / 86400000);
  if (days > 14) return '';
  if (days <= 1) return 'Ends today';
  return `Ends in ${days} days`;
}
