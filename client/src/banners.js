import { useEffect, useState } from 'react';
import { api, BASE } from './api.js';

// One shared copy of the active banners, refreshed at most once a minute.
let cache = null;
let cachedAt = 0;
let inflight = null;

export function loadBanners(force = false) {
  if (cache && !force && Date.now() - cachedAt < 60000) return Promise.resolve(cache);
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
  cream: { label: 'Ivory', dark: false, color: '#B8791F', bg: 'bg-gradient-to-br from-[#F8EADF] via-[#F2DDCB] to-[#E6CBB0]', em: '[&_em]:!text-[#8F5E1C]' },
  plum: { label: 'Plum', dark: true, color: '#C98F86', bg: 'bg-gradient-to-br from-[#240A28] via-[#5A1D60] to-[#C58BCB]', em: '[&_em]:!text-[#E7B4EC]' },
  dark: { label: 'Dark', dark: true, color: '#E0B35A', bg: 'bg-gradient-to-br from-[#14100F] via-[#2B1E15] to-[#5C4025]', em: '[&_em]:!text-gold' },
  gold: { label: 'Gold', dark: false, color: '#94682A', bg: 'bg-gradient-to-br from-[#C99A4B] via-[#E0B35A] to-[#F3D9A0]', em: '[&_em]:!text-plum' },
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
