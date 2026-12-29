import { File } from "expo-file-system";

// Expo's fetch() can't send React Native's { uri, name, type } form parts, only files and blobs.
export async function openRecording(uri: string): Promise<Blob> {
  return new File(uri);
}
