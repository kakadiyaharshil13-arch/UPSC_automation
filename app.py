import os
import subprocess
import asyncio
from fastapi import FastAPI, UploadFile, File, WebSocket, Form
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import shutil
import json

app = FastAPI()

# Enable CORS for development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Shared state for logs
log_queue = asyncio.Queue()

@app.post("/upload")
async def upload_files(
    english: UploadFile = File(...),
    hindi: UploadFile = File(...)
):
    os.makedirs("data", exist_ok=True)
    
    with open("data/english.docx", "wb") as f:
        shutil.copyfileobj(english.file, f)
    
    with open("data/hindi.docx", "wb") as f:
        shutil.copyfileobj(hindi.file, f)
    
    return {"message": "Files uploaded successfully"}

@app.post("/start")
async def start_automation(add_url: str = Form(...)):
    if not add_url.startswith("http"):
        return {"error": "Invalid URL. Must start with http"}
        
    # Run the automation in a separate process via the secure runner script
    cmd = ["python", "runner.py", add_url]
    
    # We don't wait for it here, we just start it
    # But we want to capture output and put it in the queue
    process = await asyncio.create_subprocess_exec(
        *cmd,
        stdout=subprocess.PIPE,
        stderr=subprocess.STDOUT
    )
    
    asyncio.create_task(stream_output(process))
    
    return {"message": "Automation started"}

async def stream_output(process):
    while True:
        line = await process.stdout.readline()
        if not line:
            break
        text = line.decode('utf-8', errors='replace')
        await log_queue.put(text)
    
    await process.wait()
    await log_queue.put("--- AUTOMATION COMPLETED ---\n")

@app.websocket("/ws/logs")
async def websocket_logs(websocket: WebSocket):
    await websocket.accept()
    try:
        while True:
            # Wait for new logs
            log = await log_queue.get()
            await websocket.send_text(log)
    except Exception as e:
        print(f"WebSocket error: {e}")
    finally:
        await websocket.close()

# If build exists, serve it
if os.path.exists("frontend/dist"):
    app.mount("/", StaticFiles(directory="frontend/dist", html=True), name="frontend")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="127.0.0.1", port=8000)