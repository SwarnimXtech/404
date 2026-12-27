import worker, { type Env } from '../worker/index';

// Stands in for the hosted model: always reports the secrecy line, plus one invented quote
// that the real validation has to drop.
const AI = {
  async run(_: string, input: unknown) {
    const { messages } = input as { messages: { role: string; content: string }[] };
    // The free conversation: says who was asked and repeats the last words.
    const voice = /^You are Sajag|^You are the talk coach|^You play Rohan/.exec(messages[0].content);
    if (voice) return { response: `AI ${voice[0].slice(-6)}: ${messages[messages.length - 1].content} Call 9800000000.` };
    const chat = messages[1].content;
    const line = chat.split('\n').find((l) => /kasailai|zzz-new-wording/.test(l)) ?? '';
    return {
      choices: [{ message: { content: JSON.stringify({
        about: { en: 'Someone wants you to keep a chat secret.', ne: 'कसैले कुरा लुकाउन भनिरहेको छ।', rn: 'Kasaile kura lukauna bhanirakheko cha.' },
        self_harm: false,
        other: /unreal-job/.test(chat) ? [{ quote: 'unreal-job 5000 a day', serious: true, name: { en: 'Unreal job offer', ne: 'झुटो जागिर', rn: 'Jhuto jagir' }, why: { en: 'No honest job pays this.', ne: 'यति तलब हुँदैन।', rn: 'Yeti talab hudaina.' } }] : [],
        findings: [
        { behaviour: 'secrecy', quote: line.replace(/^[^:]+: /, '') },
        { behaviour: 'threat', quote: 'this line was never written' },
      ] }) } }],
    };
  },
};
// Each test phone gets its own network address, as phones do, so that the sign-up limit is not shared.
const address = (r: Request) => {
  const from = r.headers.get('x-test-address');
  return from ? new Request(r, { headers: { ...Object.fromEntries(r.headers), 'cf-connecting-ip': from } }) : r;
};
export default { fetch: (r: Request, env: Env, c: ExecutionContext) => worker.fetch(address(r), { ...env, AI }, c) };
