import React, { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { load, save, stats, State, Craving } from './src/store';
import { askSage } from './src/coach';

const C = { bg: '#FDFBF7', ink: '#2C302E', sage: '#4A5D53', indigo: '#2D2A5E', soft: '#E9EEE9', mute: '#888E8B' };
type Tab = 'home' | 'sage' | 'journal' | 'rewards' | 'profile';
type S = NonNullable<State>;
const uid = () => Math.random().toString(36).slice(2);

const Btn = ({ t, onPress, alt }: { t: string; onPress: () => void; alt?: boolean }) => (
  <Pressable onPress={onPress} style={[st.btn, alt && st.btnAlt]}><Text style={[st.btnT, alt && { color: C.indigo }]}>{t}</Text></Pressable>
);
const Input = (p: any) => <TextInput placeholderTextColor={C.mute} {...p} style={[st.input, p.style]} />;

function Onboard({ onDone }: { onDone: (s: S) => void }) {
  const [name, setName] = useState(''); const [perDay, setPerDay] = useState('15');
  const [price, setPrice] = useState('25'); const [why, setWhy] = useState('');
  return (
    <ScrollView contentContainerStyle={st.pad}>
      <Text style={st.h1}>Quit with a friend in your pocket</Text>
      <Text style={st.p}>Meet Sage, your quit coach. A few quick questions first.</Text>
      <Text style={st.lbl}>First name</Text><Input value={name} onChangeText={setName} />
      <Text style={st.lbl}>Cigarettes per day</Text><Input value={perDay} onChangeText={setPerDay} keyboardType="numeric" />
      <Text style={st.lbl}>Price of a pack of 20</Text><Input value={price} onChangeText={setPrice} keyboardType="decimal-pad" />
      <Text style={st.lbl}>Why are you quitting?</Text><Input value={why} onChangeText={setWhy} multiline />
      <Btn t="Start my quit" onPress={() => onDone({ name: name.trim(), quitAt: Date.now(), perDay: Number(perDay) || 10, packPrice: Number(price) || 20, perPack: 20, why: why.trim(), cravings: [], rewards: [], chat: [], consent: false })} />
    </ScrollView>
  );
}

function Home({ s }: { s: S }) {
  const x = stats(s);
  return (
    <ScrollView contentContainerStyle={st.pad}>
      <Text style={st.h1}>{s.name ? `Hi ${s.name}` : 'Welcome back'}</Text>
      <View style={st.card}><Text style={st.big}>{Math.floor(x.days)}</Text><Text style={st.p}>days smoke free</Text></View>
      <View style={st.row}>
        <View style={[st.card, { flex: 1 }]}><Text style={st.mid}>{x.notSmoked}</Text><Text style={st.p}>not smoked</Text></View>
        <View style={[st.card, { flex: 1 }]}><Text style={st.mid}>{x.saved.toFixed(2)}</Text><Text style={st.p}>saved</Text></View>
      </View>
      {s.why ? <View style={st.card}><Text style={st.p}>Your reason</Text><Text style={st.q}>"{s.why}"</Text></View> : null}
      <Text style={st.small}>QuitSage is a support tool, not medical advice.</Text>
    </ScrollView>
  );
}

function Sage({ s, set }: { s: S; set: (s: S) => void }) {
  const [text, setText] = useState(''); const [busy, setBusy] = useState(false);
  if (!s.consent) return (
    <View style={st.pad}>
      <Text style={st.h1}>Before you chat with Sage</Text>
      <Text style={st.p}>Sage is an AI, not a doctor. Your messages, first name, quit progress and craving notes are sent to an AI provider to write replies. See the privacy policy for details.</Text>
      <Btn t="I agree, continue" onPress={() => set({ ...s, consent: true })} />
    </View>
  );
  const send = async () => {
    const t = text.trim(); if (!t || busy) return;
    setText(''); setBusy(true);
    const withUser = { ...s, chat: [...s.chat, { role: 'user' as const, text: t }] }; set(withUser);
    const reply = await askSage(withUser, s.chat, t);
    set({ ...withUser, chat: [...withUser.chat, { role: 'sage' as const, text: reply }] }); setBusy(false);
  };
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={st.pad}>
        {s.chat.length === 0 && <Text style={st.p}>Hi, I'm Sage. Tell me how you're feeling, or say "craving" if an urge just hit.</Text>}
        {s.chat.map((m, i) => <View key={i} style={[st.bub, m.role === 'user' ? st.me : st.sg]}><Text style={m.role === 'user' ? { color: '#fff' } : { color: C.ink }}>{m.text}</Text></View>)}
        {busy && <Text style={st.small}>Sage is typing…</Text>}
      </ScrollView>
      <View style={st.bar}><Input style={{ flex: 1, marginBottom: 0 }} value={text} onChangeText={setText} placeholder="Message Sage" /><Btn t="Send" onPress={send} /></View>
    </KeyboardAvoidingView>
  );
}

function Journal({ s, set }: { s: S; set: (s: S) => void }) {
  const [strength, setStrength] = useState(5); const [trigger, setTrigger] = useState('');
  const [mood, setMood] = useState(''); const [note, setNote] = useState('');
  const add = (resisted: boolean) => {
    const c: Craving = { id: uid(), at: Date.now(), strength, trigger: trigger.trim(), mood: mood.trim(), resisted, note: note.trim() };
    set({ ...s, cravings: [c, ...s.cravings] }); setTrigger(''); setMood(''); setNote(''); setStrength(5);
  };
  const counts: Record<string, number> = {};
  s.cravings.forEach(c => { if (c.trigger) counts[c.trigger.toLowerCase()] = (counts[c.trigger.toLowerCase()] || 0) + 1; });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return (
    <ScrollView contentContainerStyle={st.pad}>
      <Text style={st.h1}>Craving journal</Text>
      <Text style={st.lbl}>How strong? {strength}/10</Text>
      <View style={st.row}>{[1,2,3,4,5,6,7,8,9,10].map(n => <Pressable key={n} onPress={() => setStrength(n)} style={[st.dot, n <= strength && { backgroundColor: C.indigo }]}><Text style={{ color: n <= strength ? '#fff' : C.ink, fontSize: 11 }}>{n}</Text></Pressable>)}</View>
      <Text style={st.lbl}>Trigger</Text><Input value={trigger} onChangeText={setTrigger} placeholder="coffee, stress, after meals…" />
      <Text style={st.lbl}>Mood</Text><Input value={mood} onChangeText={setMood} />
      <Text style={st.lbl}>Note</Text><Input value={note} onChangeText={setNote} multiline />
      <View style={st.row}><Btn t="I resisted" onPress={() => add(true)} /><Btn alt t="I smoked" onPress={() => add(false)} /></View>
      {top && <View style={st.card}><Text style={st.p}>Most common trigger</Text><Text style={st.q}>{top[0]} ({top[1]}x)</Text></View>}
      {s.cravings.map(c => <View key={c.id} style={st.card}><Text style={st.q}>{c.resisted ? 'Resisted' : 'Smoked'} · strength {c.strength}</Text><Text style={st.small}>{new Date(c.at).toLocaleString()} {c.trigger && `· ${c.trigger}`} {c.mood && `· ${c.mood}`}</Text>{c.note ? <Text style={st.p}>{c.note}</Text> : null}</View>)}
    </ScrollView>
  );
}

function Rewards({ s, set }: { s: S; set: (s: S) => void }) {
  const [title, setTitle] = useState(''); const [days, setDays] = useState('7');
  const d = stats(s).days;
  return (
    <ScrollView contentContainerStyle={st.pad}>
      <Text style={st.h1}>Your rewards</Text>
      <Input value={title} onChangeText={setTitle} placeholder="e.g. A nice dinner" />
      <Input value={days} onChangeText={setDays} keyboardType="numeric" placeholder="Unlock after how many days?" />
      <Btn t="Add reward" onPress={() => { if (!title.trim()) return; set({ ...s, rewards: [...s.rewards, { id: uid(), title: title.trim(), costDays: Number(days) || 7 }] }); setTitle(''); }} />
      {s.rewards.map(r => {
        const ok = d >= r.costDays;
        return <View key={r.id} style={st.card}><Text style={st.q}>{r.title}</Text><Text style={st.small}>{r.claimedAt ? 'Claimed' : ok ? 'Unlocked' : `Unlocks at day ${r.costDays}`}</Text>
          {ok && !r.claimedAt && <Btn t="Claim" onPress={() => set({ ...s, rewards: s.rewards.map(x => x.id === r.id ? { ...x, claimedAt: Date.now() } : x) })} />}</View>;
      })}
    </ScrollView>
  );
}

function Profile({ s, onDelete }: { s: S; onDelete: () => void }) {
  return (
    <ScrollView contentContainerStyle={st.pad}>
      <Text style={st.h1}>Profile</Text>
      <Text style={st.p}>Quit date: {new Date(s.quitAt).toLocaleDateString()}</Text>
      <Text style={st.p}>Everything is stored on this phone. Deleting your account removes all of it.</Text>
      <Btn alt t="Delete account and data" onPress={() => Alert.alert('Delete account?', 'This permanently deletes all your QuitSage data.', [{ text: 'Cancel', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: onDelete }])} />
      <Text style={st.small}>Support: admin@simply-brilliant.net · Not medical advice.</Text>
    </ScrollView>
  );
}

export default function App() {
  const [s, setS] = useState<State>(null); const [ready, setReady] = useState(false); const [tab, setTab] = useState<Tab>('home');
  useEffect(() => { load().then(v => { setS(v); setReady(true); }); }, []);
  const set = (v: State) => { setS(v); save(v); };
  if (!ready) return null;
  const tabs: [Tab, string][] = [['home', 'Home'], ['sage', 'Sage'], ['journal', 'Journal'], ['rewards', 'Rewards'], ['profile', 'Profile']];
  return (
    <SafeAreaProvider><SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      <StatusBar style="dark" />
      {!s ? <Onboard onDone={set} /> : (
        <>
          <View style={{ flex: 1 }}>
            {tab === 'home' && <Home s={s} />}
            {tab === 'sage' && <Sage s={s} set={set} />}
            {tab === 'journal' && <Journal s={s} set={set} />}
            {tab === 'rewards' && <Rewards s={s} set={set} />}
            {tab === 'profile' && <Profile s={s} onDelete={() => { set(null); setTab('home'); }} />}
          </View>
          <View style={st.tabs}>{tabs.map(([k, l]) => <Pressable key={k} onPress={() => setTab(k)} style={{ flex: 1, padding: 14, alignItems: 'center' }}><Text style={{ color: tab === k ? C.indigo : C.mute, fontWeight: tab === k ? '700' : '400', fontSize: 12 }}>{l}</Text></Pressable>)}</View>
        </>
      )}
    </SafeAreaView></SafeAreaProvider>
  );
}

const st = StyleSheet.create({
  pad: { padding: 20, gap: 12 }, row: { flexDirection: 'row', gap: 10, flexWrap: 'wrap' },
  h1: { fontSize: 26, color: C.sage, fontWeight: '500' }, p: { fontSize: 16, color: C.ink, lineHeight: 23 },
  q: { fontSize: 17, color: C.ink, fontWeight: '600' }, small: { fontSize: 12, color: C.mute },
  big: { fontSize: 56, color: C.indigo, fontWeight: '700' }, mid: { fontSize: 28, color: C.indigo, fontWeight: '700' },
  lbl: { fontSize: 14, color: C.sage }, card: { backgroundColor: C.soft, borderRadius: 16, padding: 16, gap: 4 },
  input: { backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: '#D9DED9', padding: 12, fontSize: 16, color: C.ink },
  btn: { backgroundColor: C.indigo, borderRadius: 24, paddingVertical: 12, paddingHorizontal: 22, alignItems: 'center' },
  btnAlt: { backgroundColor: 'transparent', borderWidth: 1, borderColor: C.indigo }, btnT: { color: '#fff', fontWeight: '600', fontSize: 16 },
  bub: { padding: 12, borderRadius: 16, maxWidth: '85%' }, me: { backgroundColor: C.indigo, alignSelf: 'flex-end' }, sg: { backgroundColor: C.soft, alignSelf: 'flex-start' },
  bar: { flexDirection: 'row', gap: 8, padding: 10, alignItems: 'center' },
  dot: { width: 28, height: 28, borderRadius: 14, backgroundColor: C.soft, alignItems: 'center', justifyContent: 'center' },
  tabs: { flexDirection: 'row', borderTopWidth: 1, borderColor: '#E3E6E3', backgroundColor: '#fff' },
});
