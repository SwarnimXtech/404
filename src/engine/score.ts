import type { Finding, Level, Other, SignId } from './types';

/**
 * Starting weights from the project plan. They are a guess for a prototype, not a
 * validated scale, so the interface never shows a number to the student.
 */
export const POINTS: Record<SignId, number> = {
  flattery: 1,
  personal_details: 1,
  checking_adults: 2,
  private_app: 2,
  secrecy: 3,
  isolation: 3,
  pressure: 3,
  money_codes: 3,
  humiliation: 3,
  sexual: 5,
  meeting: 5,
  threat: 8,
};

const REPEATED = 3;
const REPEAT_BONUS = 2;
const COMBINATION_BONUS = 3;
const OTHER_SERIOUS = 3;
const OTHER_MILD = 1;

export function score(findings: Finding[], selfHarm = false, other: Pick<Other, 'serious'>[] = []): { points: number; level: Level } {
  const has = (id: SignId) => findings.some((f) => f.sign === id && f.quotes.length > 0);

  let points = 0;
  for (const f of findings) {
    if (!f.quotes.length) continue;
    points += POINTS[f.sign];
    if (f.quotes.length >= REPEATED) points += REPEAT_BONUS;
  }
  if ((has('secrecy') || has('isolation')) && (has('sexual') || has('meeting') || has('money_codes'))) {
    points += COMBINATION_BONUS;
  }

  for (const o of other) points += o.serious ? OTHER_SERIOUS : OTHER_MILD;

  if (selfHarm || has('threat') || has('meeting')) return { points, level: 'urgent' };
  if (points >= 7) return { points, level: 'many' };
  if (points >= 3) return { points, level: 'some' };
  return { points, level: 'few' };
}
