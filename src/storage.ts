import AsyncStorage from '@react-native-async-storage/async-storage';
import { Receipt } from './domain';

const KEY = 'perkbook.receipts.v1';

export async function loadReceipts(): Promise<Receipt[]> {
  const raw = await AsyncStorage.getItem(KEY);
  if (!raw) return [];
  const value: unknown = JSON.parse(raw);
  if (!Array.isArray(value)) throw new Error('Saved receipts could not be read.');
  return value.filter((item): item is Receipt =>
    typeof item === 'object' && item !== null && typeof item.id === 'string' &&
    typeof item.merchant === 'string' && Number.isSafeInteger(item.amountPaise) &&
    typeof item.purchasedOn === 'string');
}

export async function saveReceipts(receipts: Receipt[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(receipts));
}
