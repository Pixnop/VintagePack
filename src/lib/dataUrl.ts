/** Resolve a path under the deployed base URL (handles GH Pages subpath). */
export function dataUrl(rel: string): string {
  const base = import.meta.env.BASE_URL || '/';
  return base.replace(/\/$/, '') + '/' + rel.replace(/^\//, '');
}
