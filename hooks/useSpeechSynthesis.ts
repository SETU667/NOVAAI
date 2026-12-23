import { useState, useRef, useEffect } from "react";
export function useSpeechSynthesis() {
  const [voices, V] = useState<SpeechSynthesisVoice[]>([]),
    [available, A] = useState(false),
    [speaking, S] = useState(false),
    seq = useRef(0);
  useEffect(() => {
    const s = window.speechSynthesis;
    if (!s) return;
    A(true);
    const load = () => V(s.getVoices().filter((v) => v.localService));
    load();
    s.addEventListener("voiceschanged", load);
    return () => {
      seq.current++;
      s.cancel();
      s.removeEventListener("voiceschanged", load);
    };
  }, []);
  function stop() {
    seq.current++;
    window.speechSynthesis?.cancel();
    S(false);
  }
  function speak(
    text: string,
    voice: string,
    rate: number,
    done: () => void,
    fail: (s: string) => void,
  ) {
    stop();
    if (!available)
      return fail("Speech playback is unavailable in this browser.");
    const id = seq.current,
      chunks =
        text
          .replace(/```[\s\S]*?```/g, " Code block. ")
          .replace(/[*#_`~|]/g, " ")
          .replace(/\s+/g, " ")
          .trim()
          .match(/.{1,170}(?:\s|$)|.{1,170}/g) || [];
    function next() {
      if (id !== seq.current) return;
      const part = chunks.shift();
      if (!part) {
        S(false);
        done();
        return;
      }
      const u = new SpeechSynthesisUtterance(part);
      u.voice = voices.find((v) => v.voiceURI === voice) || voices[0];
      if (!u.voice) {
        S(false);
        return fail("Install a local Windows speech voice to enable playback.");
      }
      u.rate = rate;
      u.onend = next;
      u.onerror = () => {
        if (id === seq.current) {
          S(false);
          fail("Playback stopped. Try another voice.");
        }
      };
      S(true);
      window.speechSynthesis.speak(u);
    }
    next();
  }
  return { voices, available, speaking, stop, speak };
}
