/** Resolve a public asset against Vite's base so builds work from any folder. */
export function asset(path: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const clean = path.replace(/^\/+/, '');
  return `${base}${base.endsWith('/') ? '' : '/'}${clean}`;
}
