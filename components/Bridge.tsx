import { useEffect, useState } from "react";
import { Download, Copy, Monitor, Unplug } from "lucide-react";
export default function Bridge({ copy }: { copy: (s: string) => void }) {
  const [key, K] = useState(""),
    [paired, P] = useState(""),
    [info, I] = useState(""),
    [busy, B] = useState(false);
  async function call(action: string, token: string) {
    const r = await fetch("http://127.0.0.1:8765/nova/" + action, {
      method: "POST",
      redirect: "error",
      credentials: "omit",
      headers: { Authorization: "Bearer " + token },
      signal: AbortSignal.timeout(action === "status" ? 4000 : 90000),
    });
    if (!r.ok) throw Error();
    return await r.json();
  }
  useEffect(() => {
    if (!paired) return;
    let live = true;
    const timer = setInterval(
      () =>
        call("status", paired)
          .then((v) => {
            if (v.agent !== "nova-local") throw Error();
          })
          .catch(() => {
            if (live) {
              P("");
              I("Connection lost. Pair again.");
            }
          }),
      12000,
    );
    return () => {
      live = false;
      clearInterval(timer);
    };
  }, [paired]);
  async function request(action: string) {
    B(true);
    I("");
    try {
      const data = await call(action, paired || key.trim());
      if (action === "status") {
        if (data.agent !== "nova-local") throw Error();
        P(key.trim());
        K("");
      }
      I(data.result);
    } catch {
      I(
        "Could not complete the request. Check the local app, browser permissions and pairing token.",
      );
    } finally {
      B(false);
    }
  }
  return (
    <div className="stack">
      <h2>
        <Monitor /> Desktop Agent Bridge
      </h2>
      <p className="status">
        <i className={paired ? "green" : ""} />
        {paired ? "Local Agent Connected" : "Local Agent Disconnected"}
      </p>
      <p>
        Pair with your Windows 11 PC for this session. Commands run only from
        these controls. Launches and installs require desktop confirmation.
      </p>
      <div className="flex gap-2 flex-wrap">
        <a className="action" href="/nova_bridge.py" download>
          <Download /> nova_bridge.py
        </a>
        <button
          className="action"
          onClick={async () => {
            try {
              const r = await fetch("/nova_bridge.py");
              if (!r.ok) throw Error();
              copy(await r.text());
            } catch {
              I("Download the sample to view it.");
            }
          }}
        >
          <Copy /> Copy Python
        </button>
      </div>
      <details>
        <summary>Setup in PowerShell</summary>
        <pre className="snippet">
          {'py -m pip install fastapi uvicorn\n$env:NOVA_ORIGIN="' +
            location.origin +
            '"\npy nova_bridge.py'}
        </pre>
        <p>
          Run in the download folder, then paste the printed token. Allow local
          network access if prompted.
        </p>
      </details>
      {paired ? (
        <button
          className="action"
          onClick={() => {
            P("");
            I("");
          }}
        >
          <Unplug /> Disconnect
        </button>
      ) : (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            request("status");
          }}
        >
          <input
            className="min-w-0 flex-1"
            type="password"
            placeholder="Pairing token"
            aria-label="Pairing token"
            value={key}
            onChange={(e) => K(e.target.value)}
            required
          />
          <button disabled={busy} className="action">
            Pair
          </button>
        </form>
      )}
      {info && <p role="status">{info}</p>}
      {Object.entries({
        diagnostics: "System diagnostics",
        notepad: "Launch Notepad",
        install: "Install PowerToys via winget",
      }).map(([id, name]) => (
        <button
          className="action"
          key={id}
          disabled={!paired || busy}
          onClick={() => request(id)}
        >
          {name}
        </button>
      ))}
    </div>
  );
}
