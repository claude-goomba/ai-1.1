# AI Assistant 1.1

An AI assistant to help you with questions, powered by Ollama and FastAPI.

## How to Run Locally

### Prerequisites
- Python 3.8+
- [Ollama](https://ollama.com/) installed and running
- The `gemma3:270m` model pulled and running in Ollama
- (Optional) Node.js for frontend development (not required to run)

### 1. Start Ollama with the Model
```
ollama pull gemma3:270m
ollama run gemma3:270m
```

### 2. Install Python Dependencies
```
pip install fastapi uvicorn requests
```

### 3. Start the FastAPI Server
```
uvicorn main:app --reload
```

### 4. Open the Frontend
Go to [http://localhost:8000/static/index-3d.html](http://localhost:8000/static/index-3d.html) in your browser.

- The chat UI will appear. Type your question and get a response from the local AI model.

---

- All static files (HTML, JS, CSS) are served from the `/static` path.
- The backend API endpoint is `/chat` (POST, JSON: `{ "message": "your question" }`).

---

**Note:**
- Make sure Ollama is running and the model is loaded before starting the FastAPI server.
- You can change the model in `main.py` by editing the `MODEL` variable.
