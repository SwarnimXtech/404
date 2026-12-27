import type { Text } from '../engine/types';

export interface Contact {
  id: 'child' | 'police' | 'suicide' | 'cyber';
  number: string;
  tel: string;
  name: Text;
  use: Text;
  hours: Text;
  source: { label: string; url: string };
}

/**
 * Every number here was read from the source linked beside it on 26 December 2026.
 * Never add a number without a source. Phone each one before a public launch.
 */
export const CHECKED_ON = '2026-12-26';

export const CONTACTS: Contact[] = [
  {
    id: 'child',
    number: '1098',
    tel: '1098',
    name: { en: 'Child Helpline Nepal', ne: 'बाल हेल्पलाइन नेपाल' },
    use: {
      en: 'Free. For anyone under 18, about anything that worries you. Run by CWIN, a child rights organisation.',
      ne: 'निःशुल्क। १८ वर्षमुनिका जोसुकैले, जुनसुकै चिन्ताका लागि। बाल अधिकार संस्था सिविनले चलाउँछ।',
    },
    hours: { en: 'Opens at 8 AM every day. Closing time is not published.', ne: 'हरेक दिन बिहान ८ बजे खुल्छ। बन्द हुने समय प्रकाशित छैन।' },
    source: { label: 'Child Helpline International', url: 'https://childhelplineinternational.org/nepal-child-helpline-nepal-1098/' },
  },
  {
    id: 'police',
    number: '100',
    tel: '100',
    name: { en: 'Nepal Police', ne: 'नेपाल प्रहरी' },
    use: { en: 'If you or someone else is in danger right now.', ne: 'तपाईं वा अरू कोही अहिले नै खतरामा हुनुहुन्छ भने।' },
    hours: { en: 'Police control room', ne: 'प्रहरी कन्ट्रोल' },
    source: { label: 'Nepal Police Cyber Bureau', url: 'https://cyberbureau.nepalpolice.gov.np/' },
  },
  {
    id: 'suicide',
    number: '1166',
    tel: '1166',
    name: { en: 'National Suicide Prevention Helpline', ne: 'राष्ट्रिय आत्महत्या रोकथाम हेल्पलाइन' },
    use: { en: 'If you are thinking about hurting yourself, or life feels too heavy.', ne: 'आफूलाई चोट पुर्‍याउने सोच आइरहेको छ वा जीवन धेरै गह्रौँ लागेको छ भने।' },
    hours: { en: '24 hours. Free from Nepal Telecom; other networks may charge.', ne: 'चौबीसै घण्टा। नेपाल टेलिकमबाट निःशुल्क, अरू नेटवर्कमा शुल्क लाग्न सक्छ।' },
    source: { label: 'United Nations in Nepal', url: 'https://nepal.un.org/en/node/241003' },
  },
  {
    id: 'cyber',
    number: '1660 01 41516',
    tel: '16600141516',
    name: { en: 'Nepal Police Cyber Bureau', ne: 'नेपाल प्रहरी साइबर ब्यूरो' },
    use: { en: 'Toll-free. To ask about reporting online abuse, blackmail, fraud or a fake account.', ne: 'टोल फ्री। अनलाइन दुर्व्यवहार, ब्ल्याकमेल, ठगी वा नक्कली खाताको उजुरीबारे सोध्न।' },
    hours: { en: 'Office line: 01-5319044', ne: 'कार्यालय: ०१-५३१९०४४' },
    source: { label: 'Nepal Police Cyber Bureau', url: 'https://cyberbureau.nepalpolice.gov.np/' },
  },
];

export const CYBER_REPORT_URL = 'https://cyberbureau.nepalpolice.gov.np/report-cyber-crime/';
export const CYBER_EMAIL = 'cyberbureau@nepalpolice.gov.np';
export const TAKE_IT_DOWN_URL = 'https://takeitdown.ncmec.org/';

export const SOURCES = {
  worldVision: 'https://www.wvi.org/publications/research/nepal/keeping-children-safe-online-study-online-safety-among-children-nepal',
  nimjn: 'https://www.nimjn.org/en/detail/427/no-safe-place-behind-the-screen-why-online-violence-in-nepal-goes-unreported',
  black: 'https://socialmedialab.sites.stanford.edu/sites/g/files/sbiybj22976/files/media/file/black-can-a-lingusitic-analysis.pdf',
};
