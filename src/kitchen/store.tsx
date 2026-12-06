import AsyncStorage from '@react-native-async-storage/async-storage';
import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { addDays, InventoryItem, parseStoredInventory, StorageLocation, toISODate } from './logic';
import { estimateShelfLifeDays, FOOD_EMOJI, FoodType } from './shelfLife';

const STORAGE_KEY = 'pantryshare.inventory.v1';

/** Prefill for the Add food sheet, e.g. from a barcode scan. */
export type AddDraft = {
  name?: string;
  quantity?: string;
  foodType?: string;
  location?: StorageLocation;
  barcode?: string;
  notFound?: boolean;
};

type InventoryContextValue = {
  items: InventoryItem[];
  ready: boolean;
  error: string;
  addItem: (input: Omit<InventoryItem, 'id'>) => Promise<string | false>;
  removeItem: (id: string) => Promise<boolean>;
  markShared: (id: string, listingId: string) => Promise<boolean>;
  draft: AddDraft | null;
  setDraft: (draft: AddDraft | null) => void;
  receiptNotice: string | null;
  setReceiptNotice: (value: string | null) => void;
};

const InventoryContext = createContext<InventoryContextValue | null>(null);

function demoItem(id: number, name: string, quantity: string, foodType: FoodType, location: StorageLocation, daysLeft: number, today: Date, emoji: string = FOOD_EMOJI[foodType]): InventoryItem {
  const expiresOn = addDays(toISODate(today), daysLeft);
  const shelfLife = estimateShelfLifeDays(foodType, location) ?? 7;
  return { id: `demo-${id}`, name, emoji, quantity, location, foodType, purchasedOn: addDays(expiresOn, -shelfLife), expiresOn };
}

/** Sample kitchen for the demo, relative to today so something is always about to expire. */
export function demoInventory(today = new Date()): InventoryItem[] {
  return [
    demoItem(1, 'Spinach', '1 bag', 'Produce', 'Fridge', 0, today),
    demoItem(2, 'Milk', 'Half a gallon', 'Dairy', 'Fridge', 1, today),
    demoItem(3, 'Sourdough bread', 'Half a loaf', 'Bread', 'Pantry', 2, today),
    demoItem(4, 'Eggs', '6 eggs', 'Eggs', 'Fridge', 6, today),
    demoItem(5, 'Cheddar', 'Half a block', 'Dairy', 'Fridge', 5, today, '🧀'),
    demoItem(6, 'Onions', '3 onions', 'Produce', 'Pantry', 12, today, '🧅'),
    demoItem(7, 'Frozen peas', '1 bag', 'Produce', 'Freezer', 90, today, '🫛'),
    demoItem(8, 'Black beans', '2 cans', 'Canned', 'Pantry', 700, today),
  ];
}

export function InventoryProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<InventoryItem[]>(() => demoInventory());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState('');
  const [draft, setDraft] = useState<AddDraft | null>(null);
  const [receiptNotice, setReceiptNotice] = useState<string | null>(null);
  // Always save from the latest list, even if two updates happen before a re-render.
  const itemsRef = useRef(items);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then(raw => {
        const stored = parseStoredInventory(raw);
        if (mounted && stored) {
          itemsRef.current = stored;
          setItems(stored);
        }
      })
      .catch(() => { if (mounted) setError('Your saved kitchen could not be loaded. Showing sample food.'); })
      .finally(() => { if (mounted) setReady(true); });
    return () => { mounted = false; };
  }, []);

  async function save(next: InventoryItem[], failure: string): Promise<boolean> {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      itemsRef.current = next;
      setItems(next);
      setError('');
      return true;
    } catch {
      setError(failure);
      return false;
    }
  }

  async function addItem(input: Omit<InventoryItem, 'id'>) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const saved = await save([{ ...input, id }, ...itemsRef.current], 'This food could not be saved on this device. Please try again.');
    return saved ? id : false;
  }

  function removeItem(id: string) {
    return save(itemsRef.current.filter(item => item.id !== id), 'This food could not be removed. Please try again.');
  }

  function markShared(id: string, listingId: string) {
    return save(itemsRef.current.map(item => item.id === id ? { ...item, sharedListingId: listingId } : item), 'The shared status could not be saved on this device.');
  }

  return <InventoryContext.Provider value={{ items, ready, error, addItem, removeItem, markShared, draft, setDraft, receiptNotice, setReceiptNotice }}>{children}</InventoryContext.Provider>;
}

export function useInventory() {
  const value = useContext(InventoryContext);
  if (!value) throw new Error('useInventory must be used inside InventoryProvider');
  return value;
}
