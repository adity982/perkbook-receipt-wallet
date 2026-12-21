import { Platform } from 'react-native';

export async function persistPhoto(uri: string, id: string): Promise<string> {
  if (Platform.OS === 'web') return uri;
  const { File, Paths } = await import('expo-file-system');
  const source = new File(uri);
  const destination = new File(Paths.document, `${id}.jpg`);
  await source.copy(destination);
  return destination.uri;
}
