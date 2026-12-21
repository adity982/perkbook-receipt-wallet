import { Platform } from 'react-native';

export async function persistPhoto(uri: string, id: string): Promise<string> {
  if (Platform.OS === 'web') return uri;
  const { File, Paths } = await import('expo-file-system');
  const source = new File(uri);
  const destination = new File(Paths.document, `${id}.jpg`);
  await source.copy(destination);
  return destination.uri;
}

export async function deletePhoto(uri?: string): Promise<void> {
  if (!uri || Platform.OS === 'web') return;
  const { File, Paths } = await import('expo-file-system');
  if (!uri.startsWith(Paths.document.uri)) throw new Error('Photo is outside app storage.');
  const photo = new File(uri);
  if (photo.exists) photo.delete();
}
