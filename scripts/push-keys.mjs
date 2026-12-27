// Prints a key pair for push notices. Keep the private one secret: wrangler secret put VAPID_PRIVATE
const { publicKey, privateKey } = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
console.log('VAPID_PUBLIC ', Buffer.from(await crypto.subtle.exportKey('raw', publicKey)).toString('base64url'));
console.log('VAPID_PRIVATE', (await crypto.subtle.exportKey('jwk', privateKey)).d);
