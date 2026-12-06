import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useState } from 'react';
import type { Profile } from './profile/logic';
export { mentionsAllergen, parseAllergens } from './profile/logic';
export type { Profile } from './profile/logic';

const initial: Profile = { name: '', preferences: '', allergens: [], hideAllergens: true };
const key = 'pantryshare.profile.v1';

type ProfileContextValue = { profile: Profile; ready: boolean; saveProfile: (next: Profile) => Promise<boolean> };
const ProfileContext = createContext<ProfileContextValue | null>(null);

export function ProfileProvider({ children }: { children: React.ReactNode }) {
  const [profile, setProfile] = useState<Profile>(initial);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    AsyncStorage.getItem(key).then(raw => {
      if (!raw) return;
      const value: unknown = JSON.parse(raw);
      if (value && typeof value === 'object') {
        const saved = value as Partial<Profile>;
        setProfile({
          name: typeof saved.name === 'string' ? saved.name : '',
          preferences: typeof saved.preferences === 'string' ? saved.preferences : '',
          allergens: Array.isArray(saved.allergens) ? saved.allergens.filter((entry): entry is string => typeof entry === 'string') : [],
          hideAllergens: saved.hideAllergens !== false,
        });
      }
    }).catch(() => {}).finally(() => setReady(true));
  }, []);

  async function saveProfile(next: Profile) {
    try {
      await AsyncStorage.setItem(key, JSON.stringify(next));
      setProfile(next);
      return true;
    } catch { return false; }
  }

  return <ProfileContext.Provider value={{ profile, ready, saveProfile }}>{children}</ProfileContext.Provider>;
}

export function useProfile() {
  const value = useContext(ProfileContext);
  if (!value) throw new Error('useProfile must be used inside ProfileProvider');
  return value;
}
