export async function openRecording(uri: string): Promise<Blob> {
  return (await fetch(uri)).blob();
}

export async function saveRecording(bytes: ArrayBuffer, type: string) {
  return URL.createObjectURL(new Blob([bytes], { type }));
}

export function deleteRecording(uri: string) {
  URL.revokeObjectURL(uri);
}
