// Two local, gapless stems. Schedule against the audio clock so a slow canvas
// frame cannot delay a number, the greeting or the first orchestral hit.
export function createSound(clock, onError) {
  const Audio = window.AudioContext || window.webkitAudioContext;
  const tracks = [
    { file: 'dem-nguoc', start: -60000, end: clock.greetingMs },
    { file: 'troi-xuan', start: clock.greetingMs, end: clock.endMs }
  ];
  let context, enabled = false, prepared = false, elapsed, anchor;

  function reset() {
    anchor = null;
    for (const track of tracks) {
      if (track.source) {
        track.source.stop();
        track.source.disconnect();
        track.source = null;
      }
    }
  }

  function schedule(track) {
    if (!enabled || document.hidden || !track.buffer || track.source || context.state !== 'running') return;
    const ms = elapsed();
    if (ms >= track.end || ms < -65000) return;
    const now = context.currentTime;
    anchor ??= now - ms / 1000;
    const start = anchor + track.start / 1000;
    const offset = Math.max(0, now - start);
    if (offset >= track.buffer.duration) return;
    const source = context.createBufferSource();
    source.buffer = track.buffer;
    source.connect(context.destination);
    source.start(Math.max(start, now), offset);
    source.stop(anchor + track.end / 1000);
    track.source = source;
  }

  function prepare() {
    if (prepared || !Audio) return;
    prepared = true;
    for (const track of tracks) {
      if (track.bytes) continue;
      track.bytes = fetch('/assets/sounds/eve/' + track.file + '.mp3')
        .then(response => {
          if (!response.ok) throw new Error(track.file);
          return response.arrayBuffer();
        }).catch(() => null);
    }
  }

  async function decode(track) {
    const active = context;
    track.loading = true;
    try {
      const bytes = await track.bytes;
      if (context !== active) return;
      if (!bytes) throw new Error(track.file);
      const buffer = await active.decodeAudioData(bytes.slice(0));
      if (context !== active) return;
      track.buffer = buffer;
      schedule(track);
    } catch {
      if (context !== active) return;
      track.failed = true;
      track.bytes = null;
      if (enabled) onError();
    } finally {
      if (context === active) track.loading = false;
    }
  }

  function tick(ms) {
    if (!enabled || document.hidden || ms < -120000 || ms >= clock.endMs) return;
    prepare();
    // Realign after device sleep, a system clock correction or a suspended tab.
    if (anchor != null && Math.abs(context.currentTime - anchor - ms / 1000) > .15) reset();
    for (const track of tracks) {
      if (ms >= track.end) continue;
      if (track.buffer) schedule(track);
      else if (!track.loading && !track.failed) decode(track);
    }
  }

  async function toggle(readTime) {
    if (enabled) {
      enabled = false;
      reset();
      return false;
    }
    elapsed = readTime;
    try {
      context ??= new Audio();
      const active = context;
      await active.resume();
      if (context !== active) return false;
      for (const track of tracks) {
        if (track.failed) prepared = track.failed = false;
      }
      enabled = true;
      tick(elapsed());
      return true;
    } catch {
      onError();
      return false;
    }
  }

  function visibility() {
    if (!enabled) return;
    reset();
    if (!document.hidden) context.resume().then(() => tick(elapsed())).catch(onError);
  }

  function stop() {
    enabled = false;
    reset();
    context?.close().catch(() => {});
    context = null;
    for (const track of tracks) {
      track.buffer = null;
      track.loading = false;
    }
  }

  return { supported: !!Audio, prepare, tick, toggle, visibility, reset, stop };
}
