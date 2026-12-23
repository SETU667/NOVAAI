# NOVA Local for Windows 11

Extract the entire archive to a writable folder. Install Node.js 24.x (https://nodejs.org/) and Ollama (https://ollama.com/download/windows). Open Ollama. While connected, double-click Setup.cmd. It checks for the local model, pulls qwen2.5:1.5b if needed, installs pinned npm packages and builds the UI. Allow several GB of free disk space. This edition runs locally and requires no API keys or Vercel.

Once the page opens, confirm the Local AI indicator. For voice, try the microphone while still online and allow the English (US) pack to finish installing if your browser supports on-device dictation. Use a local Windows voice for readback. Browser support varies. Text works independently of speech.

## Everyday use

Double-click Start.cmd even without Wi-Fi. Keep its console open. If necessary open http://127.0.0.1:3411 manually. Use the same browser profile and address to retain history. Close the console to stop NOVA. Ollama may stay running in the system tray.

To verify offline operation disconnect Wi-Fi, restart NOVA with Start.cmd, ask a new question and try a follow-up. First replies may be slower as the model loads. If the page says Start Ollama, launch Ollama and refresh. If the model was deleted or the build is missing, rerun Setup.cmd online. If port 3411 is busy, close the previous NOVA window and console.

The local model has a 4096-token context window including output, with up to 1024 generated tokens per answer. Keep inputs short. Older messages can fall outside the window. The model can make mistakes and has no live web access. History resides in browser storage. Clearing site data deletes it. Avoid secrets. The optional Windows bridge is separate and unnecessary for chat.

For developers, tests/local.mjs is a Linux smoke test using a simulated Ollama server on an unused port 11434. Run node tests/local.mjs after building with both services stopped.
# NOVAAI
