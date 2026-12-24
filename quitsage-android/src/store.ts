import AsyncStorage from '@react-native-async-storage/async-storage';

export type Craving = { id: string; at: number; strength: number; trigger: string; mood: string; resisted: boolean; note: string };
export type Reward = { id: string; title: string; costDays: number; claimedAt?: number };
export type Msg = { role: 'user' | 'sage'; text: string };
export type State = {
  name: string; quitAt: number; perDay: number; packPrice: number; perPack: number; why: string;
  cravings: Craving[]; rewards: Reward[]; chat: Msg[]; consent: boolean;
} | null;

const KEY = 'quitsage.v1';
export async function load(): Promise<State> {
  const raw = await AsyncStorage.getItem(KEY);
  return raw ? JSON.parse(raw) : null;
}
export async function save(s: State) {
  if (s) await AsyncStorage.setItem(KEY, JSON.stringify(s));
  else await AsyncStorage.removeItem(KEY);
}

export function stats(s: NonNullable<State>, now = Date.now()) {
  const days = Math.max(0, (now - s.quitAt) / 86400000);
  const notSmoked = Math.floor(days * s.perDay);
  const saved = (notSmoked / s.perPack) * s.packPrice;
  return { days, notSmoked, saved };
}
