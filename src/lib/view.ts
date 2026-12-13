import type { Bootstrap, Stats } from './types';

/** 根据「只看我 / 看我们」选取对应视角的统计 */
export function pickStats(boot: Bootstrap | null | undefined, view: 'me' | 'we'): Stats | null {
  if (!boot) return null;
  if (view === 'me') return boot.statsByUser?.[boot.session.user.id] || boot.stats;
  return boot.stats;
}
