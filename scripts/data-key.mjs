// Prints a key that locks the database. Save it with: npx wrangler secret put DATA_KEY
// Keep a copy in a safe place. Without it nobody can read the database again, not even you.
console.log(Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64'));
