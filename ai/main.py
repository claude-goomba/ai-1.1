from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import requests
import os

# Ollama API endpoint and model
OLLAMA_URL = "http://localhost:11434/api/generate"
MODEL = "gemma3:270m"

app = FastAPI()

# Serve static files (frontend) from the current directory, but do not mount at "/"
# to avoid shadowing API routes
app.mount("/static", StaticFiles(directory=".", html=True), name="static")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

class ChatRequest(BaseModel):
    message: str

@app.post("/chat")
async def chat(req: ChatRequest):
    payload = {
        "model": MODEL,
        "prompt": req.message,
        "stream": False
    }
    try:
        r = requests.post(OLLAMA_URL, json=payload, timeout=60)
        r.raise_for_status()
        data = r.json()
        return {"response": data.get("response", "[No response]")}
    except Exception as e:
        return {"response": f"[Error: {e}]"}
