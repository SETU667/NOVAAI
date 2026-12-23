"""Local-only NOVA companion. Run with python nova_bridge.py."""
import os
import platform
import secrets
import subprocess
import sys
import hmac
import ctypes
from fastapi import FastAPI, Header, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware

origin = os.getenv("NOVA_ORIGIN", "http://localhost:3000").rstrip("/")
token = secrets.token_hex(24)
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(CORSMiddleware, allow_origins=[origin],
                   allow_methods=["POST"], allow_headers=["Authorization"])
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1"])


@app.post("/nova/{action}")
def run(action: str, authorization: str = Header(""), origin_header: str = Header("", alias="Origin")):
    if origin_header != origin or not hmac.compare_digest(authorization, "Bearer " + token):
        raise HTTPException(403, "Pair again")
    if action == "status":
        return {"agent": "nova-local", "result": "Connected"}
    if action == "diagnostics":
        return {"result": f"{platform.system()} {platform.release()} · {os.cpu_count()} logical CPUs"}
    commands = {"notepad": ["notepad.exe"], "install": ["winget.exe", "install", "--id", "Microsoft.PowerToys", "--exact", "--source", "winget"]}
    if action not in commands or sys.platform != "win32":
        raise HTTPException(400, "Unsupported action")
    command = commands[action]
    if ctypes.windll.user32.MessageBoxW(0, "Run " + " ".join(command) + "?", "NOVA", 0x124) != 6:
        return {"result": "Cancelled on desktop"}
    try:
        subprocess.Popen(command, cwd=os.environ["USERPROFILE"], creationflags=subprocess.CREATE_NEW_CONSOLE)
    except OSError:
        raise HTTPException(503, "Application unavailable")
    return {"result": "Started. Check the desktop for progress."}


if __name__ == "__main__":
    import uvicorn
    print("Browser origin:", origin, "\nPairing token:", token)
    uvicorn.run(app, host="127.0.0.1", port=8765, access_log=False)
