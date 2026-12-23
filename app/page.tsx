"use client";
import { useEffect, useState, useRef } from "react";
import dynamic from "next/dynamic";
import { motion, MotionConfig } from "framer-motion";
import {
  PanelLeft,
  Plus,
  Search,
  Settings2,
  Monitor,
  Mic,
  ArrowUp,
  Paperclip,
  Square,
  Volume2,
  Copy,
  Pencil,
  RotateCcw,
  Trash2,
  ChevronDown,
  ArrowUpRight,
  AudioLines,
  MessageSquare,
  Globe,
  Code2,
  Workflow,
  Bug,
  CalendarDays,
  Orbit,
  Cloud,
  Check,
  X,
  SlidersHorizontal,
  MessagesSquare,
  Command,
} from "lucide-react";
import { actions, modes, Mode, Thread, Message } from "../lib/chat";
import Orb from "../components/Orb";
import Modal from "../components/Modal";
import Bridge from "../components/Bridge";
import { useSpeechRecognition } from "../hooks/useSpeechRecognition";
import { useSpeechSynthesis } from "../hooks/useSpeechSynthesis";
const Markdown = dynamic(() => import("../components/Markdown"), {
  loading: () => <span>Rendering…</span>,
});
const icons = [Code2, Orbit, Bug, CalendarDays],
  modeIcons = [Globe, Code2, Workflow];
const defaults = {
  mode: modes[0] as Mode,
  rate: 1,
  voice: "",
  auto: false,
  loop: false,
};
const storage = "nova.workspace.v1";
type Pref = typeof defaults;
type Panel =
  | "Voice settings"
  | "Desktop Agent Bridge"
  | "Settings"
  | "Assistant mode"
  | "Delete chat";
export default function Home() {
  const [threads, T] = useState<Thread[]>([]),
    [id, ID] = useState(""),
    [pref, P] = useState(defaults),
    [ready, R] = useState(false),
    [storeError, W] = useState(false);
  const [small, Small] = useState(false),
    [collapsed, C] = useState(false),
    [menu, M] = useState(false),
    [panel, D] = useState<Panel | null>(null),
    [query, Q] = useState(""),
    [remove, Remove] = useState("");
  const [input, I] = useState(""),
    [editing, E] = useState<number | null>(null),
    [busy, B] = useState(false),
    [provider, V] = useState("Connecting"),
    [toast, N] = useState(""),
    [error, F] = useState(""),
    [hands, H] = useState(false);
  const box = useRef<HTMLTextAreaElement>(null),
    upload = useRef<HTMLInputElement>(null),
    log = useRef<HTMLDivElement>(null),
    follow = useRef(true),
    controller = useRef<AbortController | null>(null),
    timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined),
    loop = useRef(false),
    loaded = useRef(true);
  const speech = useSpeechSynthesis(),
    mic = useSpeechRecognition();
  const thread = threads.find((t) => t.id === id),
    messages = thread?.messages || [],
    mode = thread?.mode || pref.mode,
    ModeIcon = modeIcons[modes.indexOf(mode)];
  const state = mic.listening
    ? "Listening"
    : busy
      ? "Thinking"
      : speech.speaking
        ? "Speaking"
        : "Idle";
  function note(s: string) {
    clearTimeout(timer.current);
    N(s);
    timer.current = setTimeout(() => N(""), 3500);
  }
  function settings(p: Partial<Pref>) {
    P((prev) => ({ ...prev, ...p }));
  }
  useEffect(() => {
    try {
      const data = JSON.parse(localStorage.getItem(storage) || "null");
      if (data) {
        if (
          !Array.isArray(data.threads) ||
          !data.threads.every(
            (t: Thread) =>
              modes.includes(t.mode) &&
              Array.isArray(t.messages) &&
              t.messages.every((m) => typeof m.content === "string"),
          ) ||
          !modes.includes(data.pref?.mode)
        )
          throw Error();
        // A page closed before the first token may have a pending placeholder.
        T(
          data.threads.map((t: Thread) =>
            t.messages.at(-1)?.content === ""
              ? { ...t, messages: t.messages.slice(0, -1) }
              : t,
          ),
        );
        ID(data.id || "");
        P({ ...defaults, ...data.pref });
      }
    } catch {
      loaded.current = false;
      W(true);
    }
    R(true);
    const mq = matchMedia("(max-width: 820px)");
    function sync() {
      Small(mq.matches);
      M(false);
    }
    sync();
    mq.addEventListener("change", sync);
    fetch("/api/chat")
      .then((r) => r.json())
      .then((d) => V(d.provider))
      .catch(() => V("Offline"));
    return () => {
      mq.removeEventListener("change", sync);
      controller.current?.abort();
      controller.current = null;
      clearTimeout(timer.current);
      loop.current = false;
    };
  }, []);
  useEffect(() => {
    if (!ready || !loaded.current) return;
    const save = () => {
      try {
        localStorage.setItem(storage, JSON.stringify({ threads, id, pref }));
        W(false);
      } catch {
        W(true);
      }
    };
    const handle = setTimeout(save, busy ? 300 : 0);
    window.addEventListener("pagehide", save);
    return () => {
      clearTimeout(handle);
      window.removeEventListener("pagehide", save);
    };
  }, [ready, threads, id, pref, busy]);
  useEffect(() => {
    const el = box.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = Math.min(160, el.scrollHeight) + "px";
    }
  }, [input]);
  useEffect(() => {
    if (follow.current && log.current)
      log.current.scrollTop = log.current.scrollHeight;
  }, [messages, id, error]);
  useEffect(() => {
    function hot(e: KeyboardEvent) {
      if (e.key === "Escape") {
        M(false);
        if (!panel && (hands || state !== "Idle")) stop();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        switchTo("");
      }
    }
    window.addEventListener("keydown", hot);
    return () => window.removeEventListener("keydown", hot);
  });
  useEffect(() => {
    function hide() {
      if (document.hidden && loop.current) {
        loop.current = false;
        H(false);
        mic.cancel();
        speech.stop();
      }
    }
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, [mic, speech]);
  function stop() {
    loop.current = false;
    H(false);
    mic.cancel();
    speech.stop();
    controller.current?.abort();
    controller.current = null;
    B(false);
    T((old) =>
      old.map((t) =>
        t.messages.at(-1)?.content === ""
          ? { ...t, messages: t.messages.slice(0, -1) }
          : t,
      ),
    );
  }
  function switchTo(next: string) {
    stop();
    ID(next);
    M(false);
    D(null);
    Q("");
    I("");
    E(null);
    F("");
    follow.current = true;
    requestAnimationFrame(() => box.current?.focus());
  }
  function selectMode(m: Mode) {
    if (busy) {
      note("Finish or stop the reply before changing modes.");
      return;
    }
    settings({ mode: m });
    T((old) => old.map((t) => (t.id === id ? { ...t, mode: m } : t)));
    D(null);
  }
  async function copy(s: string) {
    try {
      await navigator.clipboard.writeText(s);
      note("Copied to clipboard");
    } catch {
      note("Copy unavailable. Select the text manually.");
    }
  }
  const restart = useRef<() => void>(() => {});
  function again() {
    if (loop.current)
      setTimeout(() => {
        if (loop.current) restart.current();
      }, 450);
  }
  function voiceError(s: string) {
    loop.current = false;
    H(false);
    note(s);
  }
  function listen(prefix: string, idx: number | null) {
    speech.stop();
    const join = (s: string) => (prefix + " " + s).trim();
    mic.listen(
      (s) => I(join(s)),
      (s) => send(join(s), idx),
      voiceError,
    );
  }
  useEffect(() => {
    restart.current = () => listen("", null);
  });
  function read(s: string) {
    speech.speak(s, pref.voice, pref.rate, again, voiceError);
  }
  function toggleMic() {
    if (hands) {
      stop();
      return;
    }
    if (mic.listening) {
      mic.stop();
      return;
    }
    loop.current = pref.loop;
    H(pref.loop);
    listen(input, editing);
  }
  async function send(text: string, index: number | null = editing) {
    text = text.trim();
    if (!text || controller.current) return;
    if (text.length > 100000) {
      voiceError("Please shorten the message to 100,000 characters.");
      return;
    }
    mic.cancel();
    speech.stop();
    const key = id || crypto.randomUUID(),
      base = index === null ? messages : messages.slice(0, index);
    const history: Message[] = [
      ...(base.at(-1)?.role === "user" ? base.slice(0, -1) : base),
      { role: "user", content: text },
    ];
    const ctrl = new AbortController();
    controller.current = ctrl;
    B(true);
    F("");
    I("");
    E(null);
    ID(key);
    follow.current = true;
    function put(answer: string, partial = false) {
      const next: Thread = {
        id: key,
        mode,
        messages:
          answer || partial
            ? [...history, { role: "assistant", content: answer }]
            : history,
      };
      T((old) => [next, ...old.filter((t) => t.id !== key)]);
    }
    put("", true);
    let answer = "";
    try {
      const r = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode, messages: history }),
        signal: ctrl.signal,
      });
      if (!r.ok)
        throw Error(
          (await r.json().catch(() => null))?.error ||
            "Unable to reach the assistant.",
        );
      const stream = r.body!.pipeThrough(new TextDecoderStream()).getReader();
      while (true) {
        const { value, done } = await stream.read();
        if (done) break;
        if (ctrl.signal.aborted) return;
        answer += value;
        put(answer);
      }
      if (!answer.trim())
        throw Error("No reply received. Check your model and API key.");
      if (ctrl.signal.aborted) return;
      if (pref.auto && speech.available) read(answer);
      else again();
    } catch (e) {
      if (!ctrl.signal.aborted) {
        put(answer);
        F(
          e instanceof Error && !(e instanceof TypeError)
            ? e.message
            : "Local stream interrupted. Check Ollama and regenerate.",
        );
        loop.current = false;
        H(false);
      }
    } finally {
      if (controller.current === ctrl) {
        controller.current = null;
        B(false);
      }
    }
  }
  async function attach(f?: File) {
    if (!f) return;
    if (
      f.size > 80000 ||
      (!f.type.startsWith("text/") &&
        !/\.(txt|csv|md|json|xml|py|ts|tsx|jsx|js|java|go|rs|sql|css|sh|yml|yaml|cpp|c|html)$/i.test(
          f.name,
        ))
    )
      return note("Choose a text or code file up to 80 KB.");
    try {
      const text = await f.text();
      if (text.includes("\0")) throw Error();
      I((s) => s + (s ? "\n" : "") + "[File: " + f.name + "]\n" + text + "\n");
      box.current?.focus();
    } catch {
      note("Could not read this file.");
    }
  }
  const filtered = threads.filter((t) =>
    t.messages.some((m) =>
      m.content.toLowerCase().includes(query.toLowerCase()),
    ),
  );
  const active = hands || mic.listening;
  return (
    <MotionConfig reducedMotion="user">
      <div
        className={
          "shell " + (collapsed ? "collapsed " : "") + (menu ? "menu" : "")
        }
      >
        {small && menu && (
          <button
            aria-label="Close navigation"
            className="shade"
            onClick={() => M(false)}
          />
        )}
        <aside inert={small ? !menu : collapsed}>
          <div className="brand">
            <img alt="" src="/icon.svg" />
            NOVA
            <button
              className="icon ml-auto"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
              onClick={() => (small ? M(false) : C(true))}
            >
              <PanelLeft />
            </button>
          </div>
          <button className="new" onClick={() => switchTo("")}>
            <Plus />
            New chat
            <span className="ml-auto flex items-center gap-1">
              <Command size={13} /> K
            </span>
          </button>
          <label className="search">
            <Search />
            <input
              type="search"
              aria-label="Search chats"
              placeholder="Search chats"
              value={query}
              onChange={(e) => Q(e.target.value)}
            />
          </label>
          <h3>Chat history</h3>
          <nav className="grow overflow-auto">
            {filtered.map((t) => (
              <div
                key={t.id}
                className={"thread " + (t.id === id ? "selected" : "")}
              >
                <button onClick={() => switchTo(t.id)}>
                  <MessageSquare />
                  <span className="truncate">{t.messages[0]?.content}</span>
                </button>
                <button
                  className="icon"
                  aria-label="Delete chat"
                  onClick={() => {
                    Remove(t.id);
                    D("Delete chat");
                  }}
                >
                  <Trash2 />
                </button>
              </div>
            ))}
            {!filtered.length && (
              <div className="empty">
                <MessagesSquare />
                {query ? "No matching chats" : "No conversations yet"}
              </div>
            )}
          </nav>
          <footer>
            <button onClick={() => D("Desktop Agent Bridge")}>
              <Monitor />
              Desktop Bridge
              <span className="dot ml-auto" />
            </button>
            <button onClick={() => D("Settings")}>
              <Settings2 />
              Settings
            </button>
          </footer>
        </aside>
        <main>
          <header className="top">
            <button
              aria-label="Open sidebar"
              className="icon opener"
              onClick={() => (small ? M(true) : C(false))}
            >
              <PanelLeft />
            </button>
            <button className="mode" onClick={() => D("Assistant mode")}>
              <ModeIcon />
              {mode}
              <ChevronDown size={15} />
            </button>
            <button
              className="cloud ml-auto"
              onClick={() => D("Settings")}
              title={"Provider: " + provider}
            >
              <span className="dot" />
              {provider}
            </button>
            <button
              className="icon"
              title="Voice settings"
              aria-label="Voice settings"
              onClick={() => D("Voice settings")}
            >
              <AudioLines />
            </button>
          </header>
          {storeError && (
            <div role="alert" className="warn">
              Storage unavailable or full. New changes may not persist.
            </div>
          )}
          <div
            className="scroll"
            ref={log}
            onScroll={(e) => {
              const a = e.currentTarget;
              follow.current =
                a.scrollHeight - a.scrollTop - a.clientHeight < 85;
            }}
          >
            {!messages.length ? (
              <motion.section
                className="welcome"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <Orb state={state} />
                <h1>
                  {state === "Idle" ? (
                    <>
                      How can I <em>help you?</em>
                    </>
                  ) : (
                    state + "…"
                  )}
                </h1>
                <p>
                  Ask a question, write code, or start a voice conversation.
                </p>
                <div className="cards">
                  {actions.map(([label, prompt], i) => {
                    const Icon = icons[i];
                    return (
                      <motion.button
                        whileHover={{ y: -4 }}
                        key={label}
                        onClick={() => {
                          stop();
                          send(prompt, null);
                        }}
                      >
                        <Icon />
                        <ArrowUpRight className="arrow" />
                        <span>{label}</span>
                      </motion.button>
                    );
                  })}
                </div>
              </motion.section>
            ) : (
              <div className="conversation">
                {messages.map((m, i) => (
                  <article key={i} className={m.role}>
                    {m.role === "user" ? (
                      <div className="bubble">{m.content}</div>
                    ) : (
                      <>
                        <div className="author">
                          <img src="/icon.svg" alt="" />
                          NOVA
                        </div>
                        {m.content ? (
                          <Markdown text={m.content} copy={copy} />
                        ) : (
                          <span className="animate-pulse">Thinking…</span>
                        )}
                      </>
                    )}
                    {m.content && (
                      <div className="tools">
                        <button
                          title="Copy"
                          aria-label="Copy"
                          onClick={() => copy(m.content)}
                        >
                          <Copy />
                        </button>
                        {m.role === "user" ? (
                          <button
                            title="Edit prompt"
                            aria-label="Edit prompt"
                            disabled={busy}
                            onClick={() => {
                              stop();
                              I(m.content);
                              E(i);
                              box.current?.focus();
                            }}
                          >
                            <Pencil />
                          </button>
                        ) : (
                          <>
                            {speech.available && (
                              <button
                                aria-label={
                                  speech.speaking
                                    ? "Stop playback"
                                    : "Read aloud"
                                }
                                title="Read aloud"
                                disabled={busy}
                                onClick={() => {
                                  if (speech.speaking) stop();
                                  else {
                                    stop();
                                    read(m.content);
                                  }
                                }}
                              >
                                {speech.speaking ? <Square /> : <Volume2 />}
                              </button>
                            )}
                            {i === messages.length - 1 && (
                              <button
                                aria-label="Regenerate response"
                                title="Regenerate response"
                                disabled={busy}
                                onClick={() =>
                                  send(messages[i - 1].content, i - 1)
                                }
                              >
                                <RotateCcw />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    )}
                  </article>
                ))}
                {error && (
                  <p role="alert" className="warn">
                    {error}
                  </p>
                )}
                {!busy && messages.at(-1)?.role === "user" && (
                  <button
                    className="action"
                    onClick={() =>
                      send(messages.at(-1)!.content, messages.length - 1)
                    }
                  >
                    Retry response
                  </button>
                )}
              </div>
            )}
          </div>
          <div className="dock">
            {messages.length > 0 && state !== "Idle" && (
              <div className="live" role="status">
                <Orb state={state} />
                {state}
                <button className="icon" aria-label="Stop" onClick={stop}>
                  <Square />
                </button>
              </div>
            )}
            <div className="composer">
              {editing !== null && (
                <div className="editing">
                  Editing replaces later replies
                  <button
                    aria-label="Cancel edit"
                    onClick={() => {
                      E(null);
                      I("");
                    }}
                  >
                    <X />
                  </button>
                </div>
              )}
              <textarea
                aria-label="Message NOVA"
                ref={box}
                rows={1}
                placeholder={mic.listening ? "Listening…" : "Message NOVA…"}
                value={input}
                onChange={(e) => I(e.target.value)}
                onPaste={(e) => {
                  if (e.clipboardData.files.length) {
                    e.preventDefault();
                    attach(e.clipboardData.files[0]);
                  }
                }}
                onKeyDown={(e) => {
                  if (
                    e.key === "Enter" &&
                    !e.shiftKey &&
                    !e.nativeEvent.isComposing
                  ) {
                    e.preventDefault();
                    send(input);
                  }
                }}
              />
              <div className="controls">
                <input
                  ref={upload}
                  type="file"
                  hidden
                  onChange={(e) => {
                    attach(e.target.files?.[0]);
                    e.target.value = "";
                  }}
                />
                <button
                  aria-label="Attach text file"
                  title="Attach text or code"
                  className="icon"
                  onClick={() => upload.current?.click()}
                >
                  <Paperclip />
                </button>
                <button className="voice" onClick={() => D("Voice settings")}>
                  <SlidersHorizontal /> Voice settings
                </button>
                <button
                  className={"icon mic ml-auto " + (active ? "on" : "")}
                  aria-label={active ? "Stop listening" : "Start microphone"}
                  title={active ? "Stop listening" : "Speak and send"}
                  onClick={toggleMic}
                  disabled={busy && !hands}
                >
                  {active ? <AudioLines /> : <Mic />}
                </button>
                <button
                  className="send"
                  aria-label={busy ? "Stop generation" : "Send message"}
                  onClick={() => (busy ? stop() : send(input))}
                  disabled={!busy && !input.trim()}
                >
                  {busy ? <Square fill="currentColor" /> : <ArrowUp />}
                </button>
              </div>
            </div>
            <div className="hint">
              NOVA can make mistakes. Verify important information.
            </div>
          </div>
        </main>
        {panel && (
          <Modal close={() => D(null)} label={panel}>
            {panel === "Desktop Agent Bridge" ? (
              <Bridge copy={copy} />
            ) : (
              <div className="stack">
                <h2>{panel}</h2>
                {panel === "Assistant mode" &&
                  modes.map((m, i) => {
                    const Icon = modeIcons[i];
                    return (
                      <button
                        className="option"
                        key={m}
                        onClick={() => selectMode(m)}
                      >
                        <Icon />
                        <span>
                          {m}
                          <small>
                            {
                              [
                                "Questions, ideas and everyday help",
                                "Design, write and debug software",
                                "Plan workflows and draft scripts",
                              ][i]
                            }
                          </small>
                        </span>
                        {mode === m && <Check className="ml-auto" />}
                      </button>
                    );
                  })}
                {panel === "Settings" && (
                  <>
                    <p className="status">
                      <Cloud /> {provider} · Qwen 2.5 1.5B
                    </p>
                    <p>
                      Chat runs on your computer. If the model is missing, run
                      Setup.cmd while online. For long conversations, only
                      recent context fits the model.
                    </p>
                    <p>
                      History stays in this browser. Voice requires local speech
                      support.
                    </p>
                    <button
                      className="action"
                      onClick={() => D("Voice settings")}
                    >
                      <AudioLines />
                      Voice settings
                    </button>
                    <button
                      className="action"
                      onClick={() => D("Desktop Agent Bridge")}
                    >
                      <Monitor />
                      Desktop Agent Bridge
                    </button>
                    <p>
                      Ctrl / ⌘ + K · New chat
                      <br />
                      Shift + Enter · New line
                      <br />
                      Esc · Stop
                    </p>
                  </>
                )}
                {panel === "Voice settings" && (
                  <>
                    <p>
                      Offline dictation requires browser support. Before
                      disconnecting, use the microphone once to install US
                      English. Playback uses installed voices only.
                    </p>
                    <label>
                      Read replies aloud
                      <input
                        type="checkbox"
                        disabled={!speech.available}
                        checked={pref.auto}
                        onChange={(e) => {
                          stop();
                          settings({ auto: e.target.checked });
                        }}
                      />
                    </label>
                    <label>
                      Hands-free conversation
                      <input
                        type="checkbox"
                        disabled={!mic.available}
                        checked={pref.loop}
                        onChange={(e) => {
                          stop();
                          settings({ loop: e.target.checked });
                        }}
                      />
                    </label>
                    <p>
                      Tap the mic to speak. Pausing sends the transcript.
                      Hands-free mode listens again after each answer. Tap the
                      mic or press Esc to end.
                    </p>
                    {!mic.available && (
                      <p>Speech recognition unavailable. You can still type.</p>
                    )}
                    {speech.available ? (
                      <>
                        <label htmlFor="voices">Playback voice</label>
                        <select
                          id="voices"
                          value={pref.voice}
                          onChange={(e) => settings({ voice: e.target.value })}
                        >
                          <option value="">System default</option>
                          {speech.voices.map((v, i) => (
                            <option value={v.voiceURI} key={i}>
                              {v.name} · {v.lang}
                            </option>
                          ))}
                        </select>
                        <label>
                          Speed · {pref.rate}×
                          <input
                            type="range"
                            min=".5"
                            max="2"
                            step=".1"
                            value={pref.rate}
                            onChange={(e) =>
                              settings({ rate: +e.target.value })
                            }
                          />
                        </label>
                      </>
                    ) : (
                      <p>Speech playback unavailable.</p>
                    )}
                    <button className="action" onClick={() => D(null)}>
                      Done
                    </button>
                  </>
                )}
                {panel === "Delete chat" && (
                  <>
                    <p>
                      This will permanently remove the conversation from this
                      browser.
                    </p>
                    <button
                      className="action"
                      onClick={() => {
                        if (remove === id) switchTo("");
                        T((old) => old.filter((t) => t.id !== remove));
                        D(null);
                      }}
                    >
                      Delete chat
                    </button>
                  </>
                )}
              </div>
            )}
            {toast && <p role="status">{toast}</p>}
          </Modal>
        )}
        {toast && !panel && (
          <div role="status" className="toast">
            {toast}
          </div>
        )}
      </div>
    </MotionConfig>
  );
}
