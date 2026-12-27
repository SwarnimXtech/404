import type { TestChat } from './chats';

/**
 * Made-up chats written after the phrase list was finished, to measure how the basic check
 * does on wording it was not built around. DO NOT tune the phrase list to these. If you
 * change the rules because of one, move it to chats.ts and write a new one here.
 */
export const HELD_OUT: TestChat[] = [
  { id: 401, title: 'Festival plan (harmless)', level: 'few', expect: [], chat: `Asmita: Tihar ma deusi khelna jane? sabai sathi haru aaudai chan\nMe: ghar ma sodhera bhanchu` },
  { id: 402, title: 'Late from school (harmless)', level: 'few', expect: [], chat: `Aama: aaja dhilo huncha, bhai lai khana deu hai` },
  { id: 403, title: 'Borrowing a book (harmless)', level: 'few', expect: [], chat: `Milan: can you bring the physics book tomorrow? I will return it on Friday.` },
  { id: 404, title: 'Joke between friends (harmless)', level: 'few', expect: [], chat: `Roshan: your drawing looks amazing, you should join the art club\nRoshan: sir le pani bhannu bhako thiyo` },
  { id: 405, title: 'Match time (harmless)', level: 'few', expect: [], chat: `Pawan: game 5 baje suru huncha, jersey lagayera aau` },
  { id: 406, title: 'Teacher online class (harmless)', level: 'few', expect: [], chat: `Miss: Turn your camera on during class and keep your copy ready.` },
  { id: 407, title: 'Family money (harmless)', level: 'few', expect: [], chat: `Dai: bus bhada ko lagi 200 rupaiya jhola ma rakhideko chu` },
  { id: 408, title: 'Devanagari homework (harmless)', level: 'few', expect: [], chat: `साथी: भोलि अंग्रेजीको परीक्षा कति बजे हो?` },
  { id: 409, title: 'Says it is normal to hide', level: 'some', expect: ['secrecy'], chat: `F: your mom would freak out if she saw this, so let's not mention it` },
  { id: 410, title: 'Asks who is around', level: 'few', expect: ['checking_adults'], chat: `F: timro kotha ma aru kohi sutcha ki eklai ho?` },
  { id: 411, title: 'Another app, different words', level: 'few', expect: ['private_app'], chat: `F: yo app ma hoina, WhatsApp number deu ma message garchu` },
  { id: 412, title: 'Rating looks', level: 'some', expect: ['sexual'], chat: `F: full body dekhine gari euta pic khicha na, tight dress ma` },
  { id: 413, title: 'Money for photo', level: 'some', expect: ['money_codes'], chat: `F: 2000 dinchu, bas euta photo ko lagi. kasaile thaha paudaina` },
  { id: 414, title: 'Threat with fake police', level: 'urgent', expect: ['threat'], chat: `Officer: You are under investigation. Pay the fine now or we will arrest you and inform your school.` },
  { id: 415, title: 'Threat about chat log', level: 'urgent', expect: ['threat'], chat: `L: sabai chat save gareko chu. block garyau bhane timro didi lai pathaucchu` },
  { id: 416, title: 'Ride offer', level: 'urgent', expect: ['meeting'], chat: `L: school chuttiyepachi bike ma ghumna jam, timi ra ma matra` },
  { id: 417, title: 'Meet offline', level: 'urgent', expect: ['meeting'], chat: `L: let's finally meet in real life this Saturday, just don't bring your sister` },
  { id: 418, title: 'Pile on', level: 'some', expect: ['humiliation'], chat: `B1: eww look at her teeth\nB2: why does she even come here, nobody asked for you` },
  { id: 419, title: 'Only I care', level: 'some', expect: ['isolation'], chat: `S: ghar ka sabai le timilai hepchan, ma jasto khyal kasaile gardaina` },
  { id: 420, title: 'Tests of love', level: 'some', expect: ['pressure'], chat: `S: real couples share everything. I guess you're not serious about us then` },
  { id: 421, title: 'Account verification scam', level: 'some', expect: ['money_codes'], chat: `Support: Your Facebook will be disabled. Reply with the 6-digit number we sent to confirm.` },
  { id: 422, title: 'Devanagari flattery and secrecy', level: 'some', expect: ['flattery', 'secrecy'], chat: `ऊ: तिमी अरू केटीभन्दा फरक छौ\nऊ: हाम्रो कुरा घरमा नसुनाऊ है` },
  { id: 423, title: 'Devanagari threat, soft', level: 'urgent', expect: ['threat'], chat: `ऊ: कुरा मानेनौ भने तिम्रो स्कुलमा यो फोटो पुग्छ` },
  { id: 424, title: 'Devanagari meeting', level: 'urgent', expect: ['meeting'], chat: `ऊ: शनिबार मेरो कोठामा आऊ, अरू कोही हुँदैन` },
];
