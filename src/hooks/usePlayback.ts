import { useAudioPlayer, useAudioPlayerStatus } from "expo-audio";

export interface Playback {
  playing: boolean;
  positionMs: number;
  /** From 0 to 1. */
  progress: number;
  toggle: () => void;
}

interface PlaybackSource {
  /** Null while the recording is downloading. */
  uri: string | null;
  durationMs: number;
}

export function usePlayback({ uri, durationMs }: PlaybackSource): Playback {
  const player = useAudioPlayer(uri, { updateInterval: 60 });
  const status = useAudioPlayerStatus(player);

  const positionMs = status.currentTime * 1000;
  const progress = status.didJustFinish
    ? 1
    : Math.min(1, positionMs / durationMs);

  const toggle = async () => {
    if (status.playing) {
      player.pause();
      return;
    }
    if (progress >= 0.98) await player.seekTo(0);
    player.play();
  };

  return { playing: status.playing, positionMs, progress, toggle };
}
