import { File, Paths } from "expo-file-system";

// Expo's fetch() can't send React Native's { uri, name, type } form parts, only files and blobs.
export async function openRecording(uri: string): Promise<Blob> {
  return new File(uri);
}

// iOS goes by the extension to tell what kind of audio a file is.
function getExtension(type: string) {
  if (type.includes("wav")) return "wav";
  if (type.includes("mpeg")) return "mp3";
  return "m4a";
}

export async function saveRecording(bytes: ArrayBuffer, type: string) {
  const name = `recording-${Date.now()}.${getExtension(type)}`;
  const file = new File(Paths.cache, name);
  await file.write(new Uint8Array(bytes));
  return file.uri;
}

export function deleteRecording(uri: string) {
  const file = new File(uri);
  if (file.exists) file.delete();
}
