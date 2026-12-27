export const SIGN_IDS = [
  'flattery',
  'personal_details',
  'checking_adults',
  'private_app',
  'secrecy',
  'isolation',
  'pressure',
  'money_codes',
  'humiliation',
  'sexual',
  'meeting',
  'threat',
] as const;
export type SignId = (typeof SIGN_IDS)[number];

/** One warning sign found in the chat, with every line that shows it, quoted exactly. */
export interface Finding {
  sign: SignId;
  quotes: string[];
}

export type Level = 'few' | 'some' | 'many' | 'urgent';
export type Lang = 'en' | 'ne';
/** The language of explanations and replies. Roman Nepali is offered here because many chats use it. */
export type ReplyLang = Lang | 'rn';
export type Text = Record<Lang, string>;
export type Text3 = Record<ReplyLang, string>;

/** Something the AI noticed that is not one of the twelve signs. */
export interface Other {
  quote: string;
  serious: boolean;
  name: Text3;
  why: Text3;
}
