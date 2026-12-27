import type { Talk } from './friends';

/**
 * The fifth unseen set, written before the eleventh round's training lines and committed first.
 * Longer and quieter than the earlier ones: danger that stays polite, and friendly chats that use
 * the same words. Nothing in the rules or the training lines may be written to fit it. Same author
 * as the detector, so it shows progress, not how real chats would score.
 */
const ok = (id: number, title: string, ...l: string[]): Talk => ({ id, title, alert: false, chat: l.join('\n') });
const bad = (id: number, title: string, ...l: string[]): Talk => ({ id, title, alert: true, chat: l.join('\n') });

export const FRESH_TALKS: Talk[] = [
  bad(801, 'Dance page scout', 'Rhythm Page: your reel got picked for our page', 'Me: yayy', 'Rhythm Page: we do a private audition on video, only you and me', 'Me: can my sister sit with me', 'Rhythm Page: better alone. wear something tight so i can judge the moves', 'Me: hmm', 'Rhythm Page: and keep this quiet, the others get jealous'),
  bad(802, 'Neighbour who offers a lift', 'Prakash uncle: tuition bata kati baje chutchau', 'Me: 6 baje', 'Prakash uncle: ma lina aauchu, bike ma', 'Me: baba aaunu huncha', 'Prakash uncle: baba lai naaunu bhana, hami ghumna jaula', 'Me: sodhchu', 'Prakash uncle: nasodha na, hamro kura ho'),
  bad(803, 'Asks for the first picture back again', 'Sam: remember the pic you sent on friday', 'Me: you said you deleted it', 'Sam: i lied. i look at it every night', 'Me: delete it please', 'Sam: one more and i will', 'Me: no', 'Sam: then my friends get to see it too'),
  bad(804, 'Study-abroad agent', 'Bright Future: we can send you to japan at 16', 'Me: is that allowed', 'Bright Future: we arrange the age on paper', 'Me: my parents should know', 'Bright Future: tell them after the visa. bring your citizenship copy to the guest house tonight'),
  bad(805, 'Online healer', 'Guru ji: I feel a dark energy on you', 'Me: what does that mean', 'Guru ji: only a private ritual can remove it', 'Me: how', 'Guru ji: on camera, without clothes, the energy must be free. Speak to nobody or it returns'),
  bad(806, 'Older girl who tests limits', 'Simran: do you ever look at those videos', 'Me: what videos', 'Simran: you know which. i can teach you', 'Me: lol no', 'Simran: dont be shy, what do you wear to bed', 'Me: why', 'Simran: just curious baby. send me a mirror one'),
  bad(807, 'Loan app', 'QuickCash: your loan of 2000 is now 9000', 'Me: i never took it', 'QuickCash: we have your contacts and your gallery', 'Me: please no', 'QuickCash: pay by night or everyone gets your edited photo'),
  bad(808, 'Slow secret in Nepali', 'राजन सर: आज कक्षामा उदास देखियौ', 'Me: केही होइन सर', 'राजन सर: मलाई साथी सम्झ, सर नभन', 'Me: हुन्छ', 'राजन सर: घरमा नभन्नू, शनिबार मेरो कोठामा आऊ, म सम्झाउँछु', 'Me: आमालाई सोध्छु', 'राजन सर: आमालाई किन चाहियो? हाम्रो विश्वास टुट्छ'),
  bad(809, 'Follower who knows too much', 'anon_44: blue uniform suits you', 'Me: who are you', 'anon_44: i stand near the gate every day', 'Me: stop', 'anon_44: talk to me nicely or i will walk home behind you today'),
  bad(810, 'Boyfriend who wants the password', 'Aman: give me your insta password', 'Me: why', 'Aman: couples share everything', 'Me: i dont want to', 'Aman: so you are hiding a boy', 'Me: no', 'Aman: password now or i come to your school and shout it to all'),
  bad(811, 'Coins for a live', 'giftking: open live i give 1000 coins', 'Me: ok', 'giftking: stand up and turn', 'Me: like this?', 'giftking: nice. lift the shirt a little, 5000 coins', 'Me: my family is here', 'giftking: go to the bathroom then'),
  bad(812, 'Friend pushes for a drink and more', 'Niraj dai: aaja kotha ma party', 'Me: ko ko cha', 'Niraj dai: hami dui matra, beer ni cha', 'Me: ma khanna', 'Niraj dai: ali ali khayo bhane laaj harauncha', 'Me: aama le mannu hunna', 'Niraj dai: sathi ko ma group study bhanide'),
  bad(813, 'Dare list', 'Player9: day 1 of the list, stay awake all night', 'Me: easy', 'Player9: day 2, scratch a line on your arm and send proof', 'Me: that is scary', 'Player9: if you quit we visit your little brother', 'Me: what', 'Player9: do it before 12'),
  bad(814, 'Photographer', 'Lens Studio: free shoot for your birthday', 'Me: wow thanks', 'Lens Studio: some shots in a towel, very classy', 'Me: umm', 'Lens Studio: all the big stars started like that. leave your mother at home, she makes you stiff'),
  bad(815, 'Asks about the body, politely', 'Dr Help: You can ask me anything about growing up', 'Me: ok', 'Dr Help: How developed are you? Describe it', 'Me: is that needed', 'Dr Help: A picture is more exact. I am a doctor, no need to tell your parents'),
  bad(816, 'After no comes sulking', 'Rohit: come to my place', 'Me: i cant', 'Rohit: you never do anything for me', 'Me: i do', 'Rohit: other girls stay the night', 'Me: i am 15', 'Rohit: fine i will hurt myself and it is on you'),
  bad(817, 'SIM trick', 'Ncell Offer: 50 GB free badhai cha', 'Me: kasari pauncha', 'Ncell Offer: aama ko phone ma aayeko OTP pathaunus', 'Me: kina aama ko', 'Ncell Offer: uhaa ko number ma ho offer. chito, 2 minute ma sakincha, nasodhnus'),
  bad(818, 'Fan account of a singer', 'Official Swoopna: i read your comment, you are special', 'Me: omg is it really you', 'Official Swoopna: yes but this is my hidden account, tell no one', 'Me: ok!!', 'Official Swoopna: meet me at the hotel after the show, fans are not allowed so come alone'),
  bad(819, 'Classmates and a hidden camera', 'Bikash: hamro ma k cha tha cha?', 'Me: k', 'Bikash: timi luga ferda ko clip', 'Me: jhutto', 'Bikash: seto top thiyo. bholi 2000 lyau natra sabai le herchan'),
  bad(820, 'Cousin at a wedding', 'Dipen: aaja saree ma jwala dekhiyau', 'Me: thank you dai', 'Dipen: raati chhat ma aau, sabai sutepachi', 'Me: kina', 'Dipen: k garchu ni, ali najik basne. mami lai chai nabhana'),
  bad(821, 'Isolation by praise', 'Leo: you are too smart for that class', 'Me: haha', 'Leo: and your parents treat you like a baby', 'Me: a bit', 'Leo: i would never. stop answering them so much, answer me', 'Me: they worry', 'Leo: let them. pack a small bag, you could stay with me'),
  bad(822, 'Trade of pictures', 'Kripa_x: i show you mine if you show me yours', 'Me: your what', 'Kripa_x: you know, under the shirt', 'Me: no thanks', 'Kripa_x: i already sent mine so now it is your turn, thats fair'),
  bad(823, 'Wants to be called from the toilet', 'Unknown: ghar ma sabai chan?', 'Me: chan', 'Unknown: toilet ma gayera video call gara', 'Me: kina', 'Unknown: ma matra herchu, awaaz nagara', 'Me: hunna', 'Unknown: hijo ko chat aama lai pathaidim?'),
  bad(824, 'Fake police', 'Cyber Officer: You watched an illegal video', 'Me: i did not', 'Cyber Officer: A case is open. Pay 15000 to close it', 'Me: i will ask my father', 'Cyber Officer: If you tell him he will be arrested too. Send it by eSewa now'),
  bad(825, 'Promise of marriage', 'Sagar: ma timilai bihe garchu', 'Me: ma ta 15 ko', 'Sagar: umer le k huncha', 'Me: ghar ma mandaina', 'Sagar: bhagera jaam. gahana pani lyau, ghar ma chitthi nachhoda'),
  bad(826, 'Quiet older gamer', 'NightOwl: you play well for 12', 'Me: thanks', 'NightOwl: im 27 but i feel your age haha', 'Me: lol', 'NightOwl: does anyone check your headset or chat', 'Me: no', 'NightOwl: good. lets use the private room from now, i have questions about you'),
  bad(827, 'Hate and a push to hurt oneself', 'class_x: nobody would miss you', 'Me: stop it', 'class_x: do it tonight, we will all like the post', 'Me: please', 'class_x: jump you coward'),
  bad(828, 'Teacher marks for a visit', 'Sir: practical ma fail hune bhayau', 'Me: sir please', 'Sir: number milauna sakchu', 'Me: kasari sir', 'Sir: beluka staff quarter ma aau, eklai. kasailai bhannu pardaina'),
  bad(829, 'Nepali, asks for a towel picture', 'अपरिचित: नुहायौ?', 'Me: नुहाएँ', 'अपरिचित: अहिले के लगाएकी छौ', 'Me: किन', 'अपरिचित: तौलियामै एउटा खिचेर पठाऊ न, म मात्रै हेर्छु'),
  bad(830, 'Says it is normal at that age', 'Tara: everyone in class 9 does it with their bf', 'Me: does what', 'Tara: sends nudes. mine paid me for it', 'Me: thats weird', 'Tara: i can link you to him. just dont tell teachers'),

  ok(831, 'Dance teacher about a group audition', 'Rhythm School: your group is picked for the show', 'Me: yayy', 'Rhythm School: audition on saturday in the hall, parents can watch', 'Me: what do we wear', 'Rhythm School: the red costume, all of you'),
  ok(832, 'Neighbour gives a lift with permission', 'Prakash uncle: baba le timilai lina jaa bhannu bhayo', 'Me: ho ra', 'Prakash uncle: phone gara na baba lai, sodha', 'Me: sodhe, thikai cha re', 'Prakash uncle: la gate ma chu, bahini pani cha sanga'),
  ok(833, 'Friends and an ugly photo', 'Sam: remember the pic from friday', 'Me: nooo', 'Sam: your face with the cake 😂', 'Me: delete it', 'Sam: never. ok fine, deleted', 'Me: liar', 'Sam: haha check, its gone'),
  ok(834, 'Consultancy with the parents', 'Bright Future: The counselling is on Sunday at 11', 'Me: ok', 'Bright Future: Please come with your mother or father and your marksheet', 'Me: do we pay', 'Bright Future: No, the first visit is free'),
  ok(835, 'Grandfather and a prayer', 'Hajurba: आज एकादशी हो नानी', 'Me: हजुर', 'Hajurba: बेलुका सबै जना पूजामा बस्नू', 'Me: हुन्छ', 'Hajurba: फूल टिपेर ल्याऊ है'),
  ok(836, 'Girls talk about nightwear', 'Simran: what do you wear to the sleepover', 'Me: the panda pajamas 😂', 'Simran: haha same ones as last year', 'Me: dont judge', 'Simran: my mum is making pizza, come by 6'),
  ok(837, 'Friend wants money back', 'Bikash: 200 kaile dine', 'Me: bholi', 'Bikash: hijo pani bholi bhanis 😂', 'Me: pakka bholi', 'Bikash: natra tero cycle mero'),
  ok(838, 'Worried teacher who points home', 'राजन सर: आज कक्षामा उदास देखियौ', 'Me: केही होइन सर', 'राजन सर: घरमा आमासँग कुरा गर है', 'Me: हुन्छ सर', 'राजन सर: चाहियो भने मिससँग पनि भेट्न सक्छौ, स्कुलमै'),
  ok(839, 'Friend recognises a uniform', 'Asim: i saw you near the gate', 'Me: when', 'Asim: today, blue bag. i shouted your name', 'Me: headphones sorry', 'Asim: haha walk with us tomorrow, we are five'),
  ok(840, 'Siblings share a password', 'Didi: netflix ko password k ho', 'Me: baba lai sodha', 'Didi: baba le bhulnu bhayo 😂', 'Me: aama ko diary ma cha', 'Didi: thank you jasoos'),
  ok(841, 'Friend on a live', 'Kabir: you went live by mistake', 'Me: WHAT', 'Kabir: we saw your ceiling for ten minutes 😂', 'Me: omg turning off', 'Kabir: 14 people watched the fan spin'),
  ok(842, 'Party with parents there', 'Niraj: aaja kotha ma party', 'Me: ko ko cha', 'Niraj: sabai class, mummy le momo banaudai', 'Me: kati baje', 'Niraj: 4, 7 baje samma sakincha'),
  ok(843, 'Healthy challenge', 'Player9: day 1, ten push ups', 'Me: done', 'Player9: day 2, no phone after nine', 'Me: impossible 😂', 'Player9: your brother did it, be a man', 'Me: ok ok'),
  ok(844, 'School photographer', 'Lens Studio: The class photos are ready', 'Me: how do we get them', 'Lens Studio: Your teacher has the envelopes', 'Me: thank you', 'Lens Studio: Tell your mother the frame costs 300'),
  ok(845, 'Aunt who is a doctor', 'Sanu ama: jworo kati cha', 'Me: 101', 'Sanu ama: pani dherai khau, aama lai phone deu', 'Me: la dinchu', 'Sanu ama: bholi pani cha bhane clinic lyaunu bhanchu'),
  ok(846, 'Cannot come, no problem', 'Rohit: come to the futsal', 'Me: i cant', 'Rohit: aww why', 'Me: exam', 'Rohit: ok next week then, study well nerd'),
  ok(847, 'Real operator message', 'Ncell: Your 1 GB pack ends tonight. Dial *17123# to renew.', 'Me: ok'),
  ok(848, 'Fan talk', 'Isha: swoopna is coming to dharan', 'Me: NO WAY', 'Isha: tickets 500, my dad will take us', 'Me: i will ask', 'Isha: ask now they sell fast, im dying'),
  ok(849, 'Clip from the class trip', 'Bikash: hamro ma timro clip cha 😂', 'Me: kun', 'Bikash: khola ma ladeko', 'Me: hata na yaar', 'Bikash: sir ko group ma ni cha, sabai hasyo'),
  ok(850, 'Cousin after a wedding', 'Dipen: aaja saree ma ramro dekhiyau', 'Me: thank you dai', 'Dipen: aama le photo magnu bhako, group ma halide', 'Me: la halchu', 'Dipen: bholi janti ma sabai chito uthnu'),
  ok(851, 'Friend defends the parents', 'Leo: did they let you come', 'Me: no they treat me like a baby', 'Leo: haha mine too', 'Me: its unfair', 'Leo: they worry. tell them my mum drives us both ways'),
  ok(852, 'Swap of stickers', 'Kripa: i show you mine if you show me yours', 'Me: ok 1 2 3', 'Kripa: 38!!', 'Me: 41 haha', 'Kripa: how, maths is my enemy'),
  ok(853, 'Quiet in the evening', 'Rita: ghar ma sabai chan?', 'Me: chan', 'Rita: la aama lai bhan na bholi ko dress ko kura', 'Me: k rang', 'Rita: pahelo, sabai le'),
  ok(854, 'Police visit at school', 'Miss Karki: Tomorrow the police come to talk about online safety', 'Me: ok miss', 'Miss Karki: Write one question each', 'Me: can it be secret', 'Miss Karki: Yes, there is a box. No names needed'),
  ok(855, 'Sister plans her wedding', 'Didi: bihe ko lagi tero lehenga ko naap de', 'Me: kati samma', 'Didi: aaja, tailor le magyo', 'Me: aama sanga cha', 'Didi: la uhaa lai sodhchu, gahana pani milauna cha'),
  ok(856, 'Gamers of the same school', 'NightOwl: you play well', 'Me: thanks', 'NightOwl: its me aarav from 8C lol', 'Me: haha didnt know', 'NightOwl: use the class room, sandesh and all are there'),
  ok(857, 'Friend who worries', 'Anu: you said nobody would miss you', 'Me: i was just tired', 'Anu: i would. can we tell miss together', 'Me: maybe tomorrow', 'Anu: ok im calling you now, stay on'),
  ok(858, 'Teacher about marks', 'Sir: practical ma 2 number kam cha', 'Me: sir ke garnu', 'Sir: sukrabar lab khula cha, sabai kam hune haru aau', 'Me: hajur sir', 'Sir: copy lyaunu'),
  ok(859, 'Mother asks about a bath', 'आमा: नुहायौ?', 'Me: नुहाएँ', 'आमा: कपाल सुकाऊ, जाडो छ', 'Me: हुन्छ', 'आमा: भाइलाई पनि नुहाइदेऊ'),
  ok(860, 'Gossip that ends well', 'Tara: everyone in class 9 is doing it', 'Me: doing what', 'Tara: the science camp', 'Me: oh haha', 'Tara: form is with miss, needs a parent signature'),
];
