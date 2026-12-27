# Security: what was tested and what was found

Checked on 26 and 27 December 2026 by the same AI that wrote the code, with automated attacks against the real Worker, real SQL and a real browser on one machine. **This is not an independent audit.** Ask someone outside the project to test it before real families use it.

## Attacks that are now automated tests

| Attack | Result | Test |
| --- | --- | --- |
| Guess a password | Slowed after 6 tries per username and address, 60 per username. A wrong password and an unknown username get the same answer | `tests/family.test.ts`, `e2e/family.spec.ts` |
| Read the database after a leak | Holds no password, session token, recovery code or child code, only salted or one-way hashes. Every value is encrypted (see below), so names, messages and alerts are unreadable without the key. Usernames, times and counts of tries stay readable | `tests/family.test.ts` |
| Steal the session with a script | The cookie is `__Host-`, HttpOnly, Secure and SameSite=Strict | both |
| Act from another website | Refused in a real browser, by fetch and by frame | `e2e/family.spec.ts` |
| Put a script in a name or a message | Shown as plain text. The content security policy also blocks it | `e2e/family.spec.ts` |
| Open another family's child, chat or alert | Refused for every action tried, also for the parent reading the child's messages | `tests/family.test.ts` |
| Inject SQL | Every value is a bound parameter | `tests/family.test.ts` |
| Use one code, or claim one username, five times at once | Exactly one succeeds | `e2e/family.spec.ts` |
| Find out who has an account by sending requests | The answer is the same either way. Sign-up does reveal that a name is taken, up to 20 times an hour | `tests/family.test.ts` |
| Tie up the server with a hostile message or a huge body | The slowest message found took 5 ms. Reading stops at 20 KB | `tests/family.test.ts` |
| Known holes in packages | `npm audit`: 0 on that day | |
| Reach the parent portal from a child's phone | Needs the parent's password. When a parent hands over a phone, the parent's session is deleted on the server, not only hidden | `tests/family.test.ts`, `e2e/family.spec.ts` |

Added in the fifth round (`tests/plus.test.ts`): paid operations refused without a plan and to a child; a second guardian who tries to manage the child; a stranger who tries to remove a guardian or open a report; and an invite code used twice.

Added in the sixth round (`tests/sajag.test.ts`, `e2e/sajag.spec.ts`, `e2e/extension.spec.ts`): a session that ends 90 days after the last visit, with the old cookie refused; the practice contact, which can never raise a real alert, appear in a report or be claimed as a username; and the background guard on a made-up chat page, which asks for each site by name and cannot send anything, because its own content policy blocks every connection.

Added in the eighth round (`tests/unseen.test.ts`, `e2e/unseen.spec.ts`): reading, answering, blocking or unlocking a locked chat without the code; guessing the code (8 wrong tries in 15 minutes); using the unlocked state of another device; ending a forgotten code early (it takes 7 days, when the messages of that day are gone); a danger in a locked chat, which must still raise an alert; and the help signal, which carries no reason and is limited to 6 an hour.

Added in the ninth round (`tests/plus.test.ts`, `e2e/plus.spec.ts`): a guardian who only gets alerts and tries to manage the child or raise their own rights; a sixth guardian; a wrong, an old and a used six-digit code; turning off the second step without the password; a device signed out from another one; and push addresses that point at another website or at the server itself. Notes between guardians are not shown to the child, a family word is never repeated in a notice, and a yes to something risky is told to the child alone. The stored secret for six-digit codes never leaves the server after it was set up.

Added in the tenth round (`tests/family.test.ts`, `e2e/family.spec.ts`): the four digits that bring a parent back from the child's portal. Guessing stops after 5 wrong tries in 15 minutes and 20 in a day. They do nothing on another device, after a new password, after signing out everywhere, or with two-step sign-in on.

Added in the eleventh round (`tests/family.test.ts`, `playwright.live.config.ts`): a copy of the database read without its key, with a wrong key, and with one row's contents moved to another row. All three fail. The file of the real local server was also searched after a full family had used it: no name and no message could be found.

## Encryption of the database

With the secret `DATA_KEY` set, every value is encrypted with AES-256-GCM before it reaches the database, with a new random number each time. The name of the row is part of the seal, so a value copied to another row is refused.

- The key is a Cloudflare secret. It is not in the code, the config file or the database.
- It protects against a leaked copy or backup of the database. It does not protect against someone who controls the running server, because the server must read messages to find a pattern.
- Usernames are part of the row names and stay readable, as do times and counts of tries.
- If the key is lost, everything stored is lost. If it is wrong or missing, the server refuses to answer instead of showing nonsense.
- There is no way yet to change to a new key without starting clean.
- `/api/status` shows `"sealed":true` when it is on.

## Problems found while testing, and fixed

1. Two messages in the same millisecond could be read in the wrong order, which hid the step-by-step pattern and lost an alert.
2. The other person could erase the messages by declining a chat that was already open, or by deleting their account. Messages now stay with the person who got them until they expire.
3. A burst of small talk could push a pattern out of the last 60 messages. It now reads the same 200 that the reader sees.
4. The size limit trusted the length the sender claimed. It now counts while reading.
5. A web address in the same message could hide a request for a private photo. The words are now also read without the address.
6. The evening numbers would have told a parent about warning signs in the chat with that same parent. Such chats are no longer counted.

7. The real server did not start at all, because its main file gave out two constants and Cloudflare accepts only the handlers there. The browser tests used a wrapper that hid this. They now also start the real server with nothing replaced.

## What remains

- The four digits for coming back are weaker than a password. A child who sees them being typed can open the parent portal on that phone. Two-step sign-in turns them off.
- The four-digit chat lock is hashed, but four digits can be guessed quickly by someone who has the database and its key. It is there against a person holding the phone. It is not encryption.
- Anyone can lie about their age, and nobody checks that a parent is a parent.
- An abuser could be the parent on the account. That is why the young person sees every alert, the check pages report nothing, Get help needs no account, and a chat with that parent never alerts them.
- More than 200 messages inside the chat, or very careful wording, can still hide a pattern.
- The stretching of passwords happens on the device (600,000 rounds of PBKDF2-SHA-256), because Cloudflare's free plan allows 10 ms of work per request. The server cannot tell whether a changed app skipped it.
- Messages are not end-to-end encrypted, because the server reads them to find a pattern. The app says who gets alerts, on every chat.
- Free answers from an AI service (Ask Sajag, the talk coach, Rohan as a friend) can be wrong or be steered by what a person pastes in. The rules live on the server, unknown phone numbers and links are taken out, and nothing is sent when someone may hurt themselves. The hosted model has not been tried yet.
- What is written to Rohan goes to the AI service when there is one. He is made up, and the strip above the message box says who writes his answers. Messages to real people never go there.
- Notices to a closed app need push keys on the server, and no real push service has been tried yet. The push carries no words.
- The secret for six-digit codes has to be stored in a readable form, so the server can read it. A copy of the database alone cannot, once `DATA_KEY` is set.
- The extension keeps today's two numbers. Which chats were already counted is held in memory until the browser closes.
- People stay signed in for 90 days after the last visit. Anyone who can unlock the phone can open the portal, so the phone's own lock matters, and Sign out ends the session on the server.
- In the preview, which has no server, the family account is kept in the viewer's own private storage, or in the browser. It holds what the database would hold.
- The language model can be talked round. A patient person who writes like a joking friend may pass it, so it can never lower a sexual message or a threat about a photo.
- The background guard reads the page of the sites a person switched on. It works out who wrote a line from its place on the page, and it was only tried on pages made for the test. A site can change its layout and blind it.
- The guard warns the person at the keyboard. It tells no parent.
