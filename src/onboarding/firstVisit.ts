import AsyncStorage from '@react-native-async-storage/async-storage';

const key = 'pantryshare.onboarding.v1';
let finishedThisSession = false;

export async function hasSeenWelcome() {
  if (finishedThisSession) return true;
  try {
    return (await AsyncStorage.getItem(key)) === 'done';
  } catch {
    return false;
  }
}

export async function finishWelcome() {
  finishedThisSession = true;
  try {
    await AsyncStorage.setItem(key, 'done');
  } catch {
    // The kitchen remains usable if device storage is temporarily unavailable.
  }
}
