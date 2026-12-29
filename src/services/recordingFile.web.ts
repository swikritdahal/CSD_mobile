export async function openRecording(uri: string): Promise<Blob> {
  return (await fetch(uri)).blob();
}
