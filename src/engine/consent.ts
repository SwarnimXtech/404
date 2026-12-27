/**
 * Works out what to say when there is no chat to read: a locked or deleted one, or one the person
 * would rather not show. It looks at age, pressure and secrecy, and never at whether somebody "agreed".
 */
export type QuestionId = 'threat' | 'stops' | 'push' | 'photo' | 'secret' | 'meet' | 'power';
export type Reply = 'yes' | 'no' | 'unsure';
export type Mine = 'under' | 'over';
export type Theirs = 'close' | 'older' | 'adult' | 'unknown';
export type Outcome = 'now' | 'age' | 'forced' | 'care' | 'fine';
/** An answer that weighs, shown to the person as the reason. */
export type Heavy = QuestionId | 'adult' | 'older' | 'unknown';

export interface Told {
  me: Mine;
  them: Theirs;
  answers: Record<QuestionId, Reply>;
}

export function judge({ me, them, answers: a }: Told): { outcome: Outcome; why: Heavy[]; photos: boolean } {
  const yes = (q: QuestionId) => a[q] === 'yes';
  const refused = a.stops === 'no';
  const gap: Heavy[] = me === 'under' && them !== 'close' ? [them] : [];
  const why: Heavy[] = [
    ...(yes('threat') ? ['threat' as const] : []),
    ...gap,
    ...(refused ? ['stops' as const] : []),
    ...(['push', 'photo', 'secret', 'meet', 'power'] as const).filter(yes),
  ];
  const photos = me === 'under' && a.photo !== 'no';
  const wants = yes('photo') || yes('meet');
  let outcome: Outcome = 'fine';
  if (yes('threat')) outcome = 'now';
  else if (gap.length && wants) outcome = 'age';
  else if (refused || yes('push') || (yes('power') && (wants || yes('secret')))) outcome = 'forced';
  else if (why.length || Object.values(a).filter((v) => v === 'unsure').length > 1) outcome = 'care';
  return { outcome, why, photos };
}
