import { useState, useRef, useEffect } from "react";
type Engine = {
  processLocally: boolean;
  lang: string;
  interimResults: boolean;
  start(): void;
  stop(): void;
  abort(): void;
  onerror: (e: { error: string }) => void;
  onend: () => void;
  onresult: (e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
};
type Constructor = {
  new (): Engine;
  available?: (o: {
    langs: string[];
    processLocally: boolean;
  }) => Promise<string>;
  install?: (o: {
    langs: string[];
    processLocally: boolean;
  }) => Promise<boolean>;
};
function engine() {
  const w = window as Window & {
    SpeechRecognition?: Constructor;
    webkitSpeechRecognition?: Constructor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
}
export function useSpeechRecognition() {
  const ref = useRef<Engine | null>(null),
    [available, availableSet] = useState(false),
    [listening, set] = useState(false);
  function cancel() {
    const r = ref.current;
    ref.current = null;
    r?.abort();
    set(false);
  }
  useEffect(() => {
    availableSet(!!engine());
    return () => {
      const r = ref.current;
      ref.current = null;
      r?.abort();
    };
  }, []);
  async function listen(
    update: (s: string) => void,
    complete: (s: string) => void,
    fail: (s: string) => void,
  ) {
    const C = engine();
    if (!C)
      return fail(
        "Speech input unavailable. Use Chrome or Edge, or type instead.",
      );
    cancel();
    try {
      const r = new C();
      ref.current = r;
      let text = "";
      if (!("processLocally" in r)) {
        ref.current = null;
        return fail("This browser lacks offline dictation. Type instead.");
      }
      r.processLocally = true;
      r.lang = "en-US";
      if (C.available) {
        const options = { langs: [r.lang], processLocally: true };
        const status = await C.available(options);
        if (ref.current !== r) return;
        if (status !== "available") {
          ref.current = null;
          if (status === "downloadable" && C.install) {
            fail(
              "Installing English speech support. Stay online until it finishes.",
            );
            if (await C.install(options))
              return fail("English installed. Tap the microphone again.");
          }
          return fail(
            "Offline English speech isn't ready. Retry while online or type.",
          );
        }
      }
      r.interimResults = true;
      r.onresult = (e) => {
        if (ref.current !== r) return;
        text = Array.from(e.results, (x) => x[0].transcript)
          .join(" ")
          .trim();
        update(text);
      };
      r.onerror = (e) => {
        if (ref.current === r) {
          ref.current = null;
          set(false);
          fail(
            e.error === "not-allowed"
              ? "Microphone access denied. Allow it in site settings."
              : "Speech input stopped (" + e.error + "). Try again or type.",
          );
        }
      };
      r.onend = () => {
        if (ref.current === r) {
          ref.current = null;
          set(false);
          if (text) complete(text);
          else fail("No speech detected. Tap the mic to retry.");
        }
      };
      r.start();
      set(true);
    } catch {
      ref.current = null;
      set(false);
      fail("Could not start microphone. Check your browser permissions.");
    }
  }
  return {
    listen,
    listening,
    available,
    cancel,
    stop: () => ref.current?.stop(),
  };
}
