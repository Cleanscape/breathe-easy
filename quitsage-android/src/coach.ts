import type { State, Msg } from './store';
import { stats } from './store';

// Set EXPO_PUBLIC_COACH_URL to the QuitSage server's chat endpoint once it is confirmed.
// Until then Sage answers from built-in supportive replies (no data leaves the phone).
const URL = process.env.EXPO_PUBLIC_COACH_URL;

export async function askSage(s: NonNullable<State>, history: Msg[], text: string): Promise<string> {
  const st = stats(s);
  if (URL && s.consent) {
    try {
      const r = await fetch(URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text, history: history.slice(-10),
          context: { firstName: s.name, daysSmokeFree: Math.floor(st.days), notSmoked: st.notSmoked, why: s.why },
        }),
      });
      if (r.ok) { const j = await r.json(); const t = j.reply ?? j.message ?? j.text; if (t) return String(t); }
    } catch {}
  }
  const t = text.toLowerCase();
  if (/(craving|urge|smoke now|want a cig|tempt)/.test(t))
    return `That urge is real, and it will pass in about 5 to 10 minutes. Try this: breathe in for 4, out for 6, ten times, and drink a glass of water. You are ${Math.floor(st.days)} days in${s.why ? ` and you told me you're doing this for "${s.why}"` : ''}. Want to log this craving afterwards?`;
  if (/(slip|smoked|relapse|failed)/.test(t))
    return 'One cigarette does not erase your progress. Be kind to yourself, note what triggered it, and set your quit date again if you want a fresh start. What was going on just before?';
  return `You've avoided about ${st.notSmoked} cigarettes so far${s.name ? ', ' + s.name : ''}. Tell me what's making today hard and we'll find one small thing to do about it.`;
}
