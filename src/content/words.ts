import { tidy } from '../i18n/tidy';
import type { Text } from '../engine/types';

export type Who = 'parent' | 'teacher' | 'relative' | 'friend';
export type What = 'uncomfortable' | 'photo' | 'threat' | 'money' | 'bullying';

const OPEN: Record<Who, Text> = {
  parent: { en: 'I need to tell you something, and I need you to listen first and not be angry.', ne: 'मलाई एउटा कुरा भन्नु छ। पहिले सुनिदिनुहोस्, नरिसाउनुहोस् है।' },
  teacher: { en: 'I would like to talk to you in private about something that happened online.', ne: 'सर/मिस, अनलाइनमा भएको एउटा कुराबारे तपाईंसँग एकान्तमा कुरा गर्नु थियो।' },
  relative: { en: 'I trust you, so I want to tell you about something that is worrying me.', ne: 'म तपाईंलाई विश्वास गर्छु, त्यसैले मनमा खट्किएको एउटा कुरा भन्न चाहन्छु।' },
  friend: { en: 'Can I tell you something? Please keep it off the group chats.', ne: 'एउटा कुरा भनूँ? ग्रुपमा चाहिँ नभन है।' },
};
const MIDDLE: Record<What, Text> = {
  uncomfortable: { en: 'Someone online has been sending me messages that make me uncomfortable.', ne: 'अनलाइनमा एक जनाले पठाएका सन्देशले मलाई असहज लागिरहेको छ।' },
  photo: { en: 'Someone online keeps asking me for private photos.', ne: 'अनलाइनमा एक जनाले मसँग निजी फोटो मागिरहेको छ।' },
  threat: { en: 'Someone online is threatening me, and I am scared.', ne: 'अनलाइनमा एक जनाले मलाई धम्की दिइरहेको छ, र मलाई डर लागेको छ।' },
  money: { en: 'Someone online took my money or got into my account.', ne: 'अनलाइनमा एक जनाले मेरो पैसा वा खाता लग्यो।' },
  bullying: { en: 'Some people are bullying me online, and it is not stopping.', ne: 'केही जनाले मलाई अनलाइनमा हेपिरहेका छन्, र यो रोकिएको छैन।' },
};
const CLOSE: Record<Who, Text> = {
  parent: { en: 'I have the messages saved. Can you help me decide what to do?', ne: 'मैले सन्देशहरू राखेको छु। अब के गर्ने, सहयोग गर्नुहोस् न।' },
  teacher: { en: 'I have the messages saved. When could I see you?', ne: 'मैले सन्देशहरू राखेको छु। कहिले भेट्न सकिन्छ?' },
  relative: { en: 'I have the messages saved. Can we talk today?', ne: 'मैले सन्देशहरू राखेको छु। आज कुरा गर्न मिल्छ?' },
  friend: { en: 'Will you come with me when I tell an adult?', ne: 'ठूलो मान्छेलाई भन्न जाँदा मसँग जान्छौ?' },
};

export const compose = (who: Who, what: What, lang: 'en' | 'ne') =>
  tidy(`${OPEN[who][lang]} ${MIDDLE[what][lang]} ${CLOSE[who][lang]}`);
