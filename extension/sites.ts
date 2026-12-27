import type { Lang, SignId } from '../src/engine/types';

/** Where the guard can run, once the person allows that site in Chrome's own question. */
export const SITES = [
  { id: 'messenger', name: 'Messenger', match: ['https://www.messenger.com/*', 'https://www.facebook.com/*'], only: /^https:\/\/www\.(messenger\.com|facebook\.com\/messages)/ },
  { id: 'instagram', name: 'Instagram', match: ['https://www.instagram.com/*'], only: /^https:\/\/www\.instagram\.com\/direct/ },
  { id: 'whatsapp', name: 'WhatsApp Web', match: ['https://web.whatsapp.com/*'], only: /^https:\/\/web\.whatsapp\.com/ },
  { id: 'telegram', name: 'Telegram Web', match: ['https://web.telegram.org/*'], only: /^https:\/\/web\.telegram\.org/ },
  { id: 'discord', name: 'Discord', match: ['https://discord.com/*'], only: /^https:\/\/discord\.com\/channels/ },
] as const;

/** From the page to the extension's own background script, and back. It never leaves the computer. */
export interface Ask { sajag: 'read'; lines: { me: boolean; text: string }[] }
/** `asked` is the serious thing they asked for just now, if any, so that a yes to it can bring a reminder. */
export interface Told { risk: 'none' | 'watch' | 'strong' | 'urgent'; friends: boolean; seen: string[]; cover: number[]; lang: 'en' | 'ne'; paused: boolean; asked?: SignId | null }
export interface AskBefore { sajag: 'before'; text: string; asked?: SignId | null }
export type Before = 'details' | 'hurt' | 'yes' | null;

/** What the extension keeps: today's numbers and the choices made in the panel. No name, no words, no address of a chat. */
export interface Kept { lang?: Lang; day?: { date: string; chats: number; worrying: number }; notices?: boolean; evening?: boolean }
export const today = () => new Date().toDateString();
