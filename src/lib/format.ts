const RELATIVE_UNITS: { unit: Intl.RelativeTimeFormatUnit; ms: number }[] = [
  { unit: 'year', ms: 1000 * 60 * 60 * 24 * 365 },
  { unit: 'month', ms: 1000 * 60 * 60 * 24 * 30 },
  { unit: 'week', ms: 1000 * 60 * 60 * 24 * 7 },
  { unit: 'day', ms: 1000 * 60 * 60 * 24 },
  { unit: 'hour', ms: 1000 * 60 * 60 },
  { unit: 'minute', ms: 1000 * 60 },
];

const rtf = new Intl.RelativeTimeFormat('fr', { numeric: 'auto' });

export function formatRelative(date: string | null): string {
  if (!date) return '—';
  const d = new Date(date).getTime();
  if (Number.isNaN(d)) return '—';
  const diff = d - Date.now();
  for (const { unit, ms } of RELATIVE_UNITS) {
    if (Math.abs(diff) >= ms) return rtf.format(Math.round(diff / ms), unit);
  }
  return rtf.format(Math.round(diff / 1000), 'second');
}

const numberFormatter = new Intl.NumberFormat('fr-FR');

export function formatCount(n: number): string {
  if (n >= 1_000_000) return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 10_000) return Math.round(n / 1000) + 'k';
  if (n >= 1000) return (n / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
  return numberFormatter.format(n);
}

export function getLogoUrl(logo: string | null): string | undefined {
  if (!logo) return undefined;
  if (logo.startsWith('http')) return logo;
  return 'https://mods.vintagestory.at/' + logo.replace(/^\//, '');
}

export function downloadUrlForFileId(fileid: number): string {
  return `https://mods.vintagestory.at/download?fileid=${fileid}`;
}

export function modPageUrl(modidstr: string): string {
  return `https://mods.vintagestory.at/show/mod/${encodeURIComponent(modidstr)}`;
}

const VERSION_TAG = /^v?(\d+)\.(\d+)(?:\.(\d+))?(?:-[A-Za-z0-9.+-]+)?$/;

/** Extract numeric (major, minor, patch) from a "v1.20.1" style tag. */
export function parseGameVersionTag(tag: string): [number, number, number] | null {
  const m = VERSION_TAG.exec(tag);
  if (!m) return null;
  return [Number(m[1]), Number(m[2]), Number(m[3] ?? 0)];
}

export function compareGameVersions(a: string, b: string): number {
  const pa = parseGameVersionTag(a);
  const pb = parseGameVersionTag(b);
  if (!pa && !pb) return a.localeCompare(b);
  if (!pa) return 1;
  if (!pb) return -1;
  for (let i = 0; i < 3; i++) {
    if (pa[i] !== pb[i]) return pb[i] - pa[i];
  }
  return 0;
}

/** Returns the highest game version tag in a release's gameTags. */
export function highestGameVersion(tags: string[]): string | null {
  const sorted = [...tags].filter(t => parseGameVersionTag(t)).sort(compareGameVersions);
  return sorted[0] ?? null;
}
