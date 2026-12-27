# Build plan: seven phases

Each phase ended with its tests passing before the next one began.

| Phase | What was built | How it was tested |
| --- | --- | --- |
| 1. Foundation | Design tokens, fonts, content security policy, project set-up | Type check and production build |
| 2. Engine | Masking, phrase and idea rules, fixed level rules, `/api/check` Worker | Unit tests, 20 planned chats, 3 attack chats, 24 unseen chats |
| 3. Home | Hero with a marked chat, live pattern demo, navigation, English and Nepali | Seven widths from 320 to 1920 px, both languages |
| 4. Checker | Paste, on-device screenshot reading, review and hiding, two check modes | English, dark mode and Nepali screenshots; a test fails if an image leaves the browser |
| 5. Results | Level in words, quoted lines, reasons, next steps, reply, self-harm path | Browser tests for every level and for a failed AI service |
| 6. Learn and Get help | Six lessons, five practice chats, contacts, message helper, reporting guide | Every practice chat and lesson check completed in a browser |
| 7. Finish | Offline use, accessibility, visual review, documentation | 97 unit tests and 44 browser tests; automated accessibility scan with no violations |

## Second round: the toolkit

| Part | What it does that a general AI chat does not | How it was tested |
| --- | --- | --- |
| Any text | Reads any message, offer or post, with quotes checked against the text and a level set by fixed rules | Unit tests and browser tests with a stand-in AI |
| Whole chat | Opens a WhatsApp, Instagram, Messenger or Telegram export on the device and dates the first time each sign appeared | Unit tests for each format, including zip files and Nepali digits |
| Links and profiles | Shows who owns an address and what is odd about it, without opening it | 19 real and made-up addresses |
| Adult report | A PDF the student edits, with a page that tells the adult how to react | PDF saved in a browser in both languages |
| Evidence pack | Screenshots with SHA-256 fingerprints, links and dates to attach to a Cyber Bureau form | Fingerprints compared with an independent calculation |
| Class view | Anonymous codes show which signs a class misses, from five students up | Codes checked for typing errors and round trips |
| Share menu, extension | Sends a message from another app without copying it | A real form post to the service worker; the extension loaded in Chromium. The right-click step was tested in the fourth round |

## Third round: families and the demo chat

| Part | What it does | How it was tested |
| --- | --- | --- |
| Pattern indicator | Repeated secrecy, going on after a no, pressure, photo requests, isolation, step-by-step moves, meeting, crowding | Unit tests; quiet on every harmless made-up chat |
| Accounts | A parent opens and runs the account under 18, and hands it over at 18. An adult runs their own | The same tests on memory and on real SQL, then in a browser with three phones |
| Demo chat | Real messages between accounts, with the check built in | Browser tests on phone and desktop |
| Automatic alerts | To the parent, or to an adult's chosen person. Behaviours only, never words or names | Tests that fail if a message or a name appears in an alert |
| How to use, simpler home | Four starting points instead of eight sections | Both languages, 320 to 1920 px, accessibility scan |
| Security | See [SECURITY.md](SECURITY.md) | |

## Fourth round: simple enough to show in two minutes

The site had grown to four doors, nine tools and long pages. The features stayed; the choices on each screen went down.

| Part | What changed | Tested by |
| --- | --- | --- |
| First screen | Two choices: check a chat as a guest, or protect my family | Browser test counts the links |
| Guest mode | One box for text, a link, a screenshot or a chat file. One tap gives a result on the device. AI is a second, separate step with the exact text shown first | Browser tests, including that nothing is sent |
| What could happen next | Where each tactic can lead, always worded as "may", with a line that it is not a prediction about the person | Browser test |
| Child portal | A full messenger: unread marks, times, typing, a safety panel, ready words to say no, and a second thought before sending contact details or hurtful words | Browser tests on phone and desktop |
| Parent portal | Child status and alerts first; settings behind "Manage" | Browser tests, server tests |
| Switching | Child to parent takes the parent's password. Parent to child ends the parent's session on that device. Only the made-up family switches freely | Server and browser tests |
| Guided demo | Eight steps (nine since the fifth round) through both portals with the real service, then free writing | Every step checked for fit and accessibility in both languages |
| Extension | One box, "Read the chat on this page", a shortcut (Alt+Shift+S) | Real mouse clicks in Chromium on a made-up chat page: right-click on text, right-click on a link, the shortcut and the read button. Not tested on WhatsApp Web, Instagram or Messenger |

## Fifth round: accuracy and a business model

| Part | What changed | Tested by |
| --- | --- | --- |
| Accuracy | 58 new unseen chats were written first, then a small model was trained and added to the phrases | The accuracy page's numbers are measured on every test run |
| Weekly report | Counts, busy days, behaviours and a question to ask. No names or words, and the child can open the same page | Server and browser tests |
| Quiet hours | Messages from outside the family wait until morning. Checks and alerts still run at once | Server and browser tests |
| Second guardian | A second adult gets the same alerts by code, cannot manage the child, and is shown to the child | Server and browser tests |
| Safety API | Other apps can send a message and get signs back | Tests for keys, limits, bad requests and other websites |
| Plans | Safety is free, comfort is paid. No payment exists | Browser tests in both languages |

## Sixth round: Sajag

The product is now called Sajag (सजग, "alert").

| Part | What changed | Tested by |
| --- | --- | --- |
| Our own language model | A small transformer that first learned English, Nepali and Roman Nepali by guessing the next word piece, then which conversations end in danger. It runs on the device and on the family's server | 50 unseen conversations, real SMS threads, and a comparison with the trained original |
| Friends before alerts | Alerts for unseen dangerous conversations rose from 5 to 18 of 25, with 24 of 25 friendly ones still left alone. The rules read single messages, the model reads the whole conversation. A joke threat between friends no longer alerts a parent. Requests for private photos and threats with photos are never taken as a joke | Unit tests, Rohan's friendly set |
| Background guard | The extension reads along on chat sites the person allows one by one, covers a dangerous message, and asks before a phone number is sent. No network access, nothing stored | Chromium, on made-up chat pages under the real addresses. Not yet on the real sites |
| Staying signed in | A session ends 90 days after the last visit. A copy without a server keeps the family on the device | Unit and browser tests |
| More tools | Sorted into Free, Plus, School and API. New: talk coach, photo safe, account check-up, family agreement, words to tell a parent | Browser tests in both languages, 320 to 1920 px |
| Rohan | A demo contact in the messenger. He jokes like a friend, pushes like a stranger, or says your words. Alerts from him are marked as practice | Unit and browser tests |
| Repairs | Quick exit inside a frame left an empty page. Button rows wrapped badly on small phones. A notice repeated on every tab | Browser tests |

## Seventh round: answers in your own language

| Part | What changed | Tested by |
| --- | --- | --- |
| Ask Sajag | A page where a person writes in their own words, in English, Nepali or Roman Nepali, and gets an answer in the same language. With an AI service it is written freely. Without one, our own model finds the subject and picks an answer we wrote | Unseen questions, unit tests, browser tests at 360 px |
| A bigger language model | About 1.65 million numbers instead of 520,000, with real Nepali comments added to what it reads first, and a third job: understanding questions | Cross-validation and the unseen sets |
| Rohan | As a friend he answers what was really written. As a stranger he still plays fixed lines, so no AI writes grooming messages | Unit and browser tests |
| Talk coach | The parent describes what happened and gets the fitting card, plus words written for the situation when there is an AI service | Unit and browser tests |
| Profile check | Reads a pasted bio, the numbers and the first messages before the seven questions | Unit and browser tests |
| Removed | Account check-up and family agreement, which were only lists. "Words to tell a parent" is now part of Ask Sajag. The report and the first ten minutes open from a result or an alert | Every tool in the list opens and works |
| Phones | Every page measured at 320, 360, 390, 430 and 844 px in both languages: nothing wider than the screen, nothing cut off, and buttons big enough for a thumb | A script and browser tests |

### Why these paid tools

- 85% of 900 Nepali parents had never discussed online abuse with their child, and 70% did not know what could expose a child to it (ChildSafeNet, reported by the Kathmandu Post, 6 July 2025). The talk coach gives the first sentence.
- Children in Nepal keep quiet because they fear blame and leaks (ECPAT and CKB Nepal, 2026). The message to a parent in Ask Sajag is free, and the talk coach says what to leave out.
- AI-made nude photos are used for blackmail (OnlineKhabar, 1 December 2026). Photo safe closes one easy way in.
- Parents abroad and at home complain that monitoring apps raise useless alerts, and children that they are spied on (MIT Technology Review, 19 August 2026). So alerts wait for a pattern, never quote messages, and the child sees each one.

## Eighth round: when nobody can see the chat

| Part | What was built | Tested by |
| --- | --- | --- |
| Locked chats | A lock in our messenger that hides the words while the safety check goes on | Unit and browser tests |
| Hidden chats elsewhere | A guide for parents by situation and signs, with what Sajag cannot see | Unit and browser tests |
| "We both agreed" | A private check on age, pressure and pictures. Liking between people of the same age counts as normal | Unit and browser tests |
| Asking for help | One button to one adult, without a reason | Unit and browser tests |
| How it differs | The page `#why`, with sources | Browser tests |
| Simpler screens | One box on the front page, tools under tabs by plan, parts from Base UI | Browser tests, accessibility check, phone sizes |

## Ninth round: three plans that work, and notices

Class tools, the paid API and the photo tool were removed. They are still listed above, in the round that built them.

| Part | What was built | Tested by |
| --- | --- | --- |
| Free, Premium, Family | One list of features drives the plans page and the tiles for each child. A locked tile opens the real thing in one tap | Unit tests, a browser test with three people |
| Guardians | Up to five, with their own accounts and two levels of rights. Alerts can be taken on and closed together | Unit and browser tests |
| Security add-on | Six-digit codes, devices, new sign-ins, copycat contacts | RFC 6238 test values, unit and browser tests |
| Notices | "Any suspicious chats today?" each evening, awareness thoughts, a private reminder after a yes | Unit and browser tests |
| Earlier recognition | 169 new training conversations, a lower limit, and a view of how far a chat has gone from the first sign | 40 new conversations that were never trained on |
| Clean start | A new storage name, live changes between tabs, and an erase button | Unit and browser tests |
| Extension 0.5 | Today's numbers, notices, the evening question, a stop before a risky yes | Browser test in Chrome |

What families pay for elsewhere: Qustodio, Aura and Bark sell reports, more adults and account protection (prices and links are in the business plan). A study of 19 parent and teen pairs found that they value openness and trusted relatives, and want finer control over privacy (CO-oPS, arXiv 2503.22995). In a study of 217 parents, about a third first learned of a risk from an alert, and about a quarter saw harm to trust (JMIR 2025, e66349). So a child sees every alert, who gets it, and that somebody is helping.

## Tenth round: portals that switch, and ready to go online

| Part | What was wrong | What it does now |
| --- | --- | --- |
| Switching | It led to a page in between, the front page flashed, and coming back needed username and password | One sheet, one tap, and four digits to come back |
| Screens | Two scrollbars on Help, children in random order, names that differed between a tab and its page, a cut-off word in Nepali | Fixed, and walked through on phone, tablet and computer sizes, in English and Nepali |
| Titles | Every portal page had the same browser title | Child portal, Parent portal, and a name for every page |
| Going online | Notes in the README | `docs/CLOUDFLARE.md`, `AGENTS.md` and `npm run connect` |

## Eleventh round: every area, measured

| Part | What was weak | What it does now |
| --- | --- | --- |
| Server | It had never been started as shipped, and it did not start | It starts, and a browser test walks a parent, a child and a stranger through it, alert included |
| Without hosting | Nothing to show without a Cloudflare account | `npm run live`: the real server and database on a laptop, `--phones` for a temporary address |
| Detection | 56 of 75 dangerous unseen conversations, 5 of 75 friendly ones flagged | 63 and 3. About 230 more training conversations, three trained models averaged into one, and one message alone is no longer called a course |
| Ask Sajag without AI | 59 of 71 unseen questions | 57. The new model reads chats better and questions slightly worse |
| Security | A copy of the database could be read | Every value is encrypted, with the key outside the database |
| Speed | 509 KB of code before the first page | 223 KB. On a slow phone the page appears after 2.2 seconds instead of 3.4 |
| Business | A scenario without a test | A break-even point, ten talks to hold now, a pilot with targets fixed beforehand, a price test |

What no code can raise: real chats, real users, an outside security test, a public server and proof that anyone pays.

## Where this differs from the hackathon plan

- **Site language is English or Nepali. Results are also in Roman Nepali.** A third full translation of every page would add little, because the Roman Nepali matters most in the explanation and the reply.
- **The reasons for the twelve signs are fixed text**, not AI writing. The AI also writes a short summary and may point out something outside the twelve signs. Both are labelled as written by AI. The code drops any quote that is not in the text, and any wording that calls a chat safe or a person a criminal.
- **The Cyber Bureau has no online form.** The plan calls it an "online report form". The page offers PDF forms that are handed in or emailed, so the app explains that.
- **1166 was added** for students who may hurt themselves. The number, operator and cost come from the UN in Nepal.
- **Both checks are joined.** The on-device rules also run beside the AI, so a threat found by either one is kept.

## Left for later

An Android app that guards chats on the phone itself, automatic police reports, a Play Store release and payment.
