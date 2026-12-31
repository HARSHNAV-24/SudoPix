import os, time
from pathlib import Path
import numpy as np, tensorflow as tf
from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel
import dlx, vision

HERE = Path(__file__).parent
ROOT = HERE.parent
MAX_BYTES = int(os.getenv("MAX_UPLOAD_MB", "10")) * 1024 * 1024
LOW_CONF = float(os.getenv("LOW_CONFIDENCE", "0.90"))
model = tf.keras.models.load_model(os.getenv("MODEL_PATH", HERE / "models/sudoku_cnn.keras"))
app = FastAPI(title="SudoPix")

class Grid(BaseModel):
    grid: list[list[int]]

def check(g):
    if len(g) != 9 or any(len(r) != 9 or any(not 0 <= v <= 9 for v in r) for r in g):
        raise HTTPException(422, "The grid must be 9x9 with digits 0-9.")

@app.get("/api/health")
def health():
    return {"status": "ok"}

@app.post("/api/recognize")
def recognize(image: UploadFile = File(...)):
    start = time.perf_counter()
    data = image.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "That image is too large.")
    if not data.startswith((b"\xff\xd8", b"\x89PNG", b"RIFF")):
        raise HTTPException(415, "Please upload a JPG, PNG or WEBP image.")
    try:
        found = list(vision.cells(vision.warp_grid(vision.decode(data))))
    except ValueError as e:
        raise HTTPException(422, str(e))
    if not found:
        raise HTTPException(422, "A grid was found but no digits. Try a clearer photo.")
    probs = model(np.array([d for *_, d in found])[..., None], training=False).numpy()
    grid = [[0]*9 for _ in range(9)]
    conf = [[1.0]*9 for _ in range(9)]
    for (r, c, _), p in zip(found, probs):
        grid[r][c], conf[r][c] = int(p.argmax()) + 1, float(p.max())
    return {"grid": grid, "confidence": conf,
            "low": [[r, c] for r in range(9) for c in range(9) if conf[r][c] < LOW_CONF],
            "ms": round((time.perf_counter() - start) * 1000)}

@app.post("/api/solve")
def solve(body: Grid):
    g = body.grid
    check(g)
    bad = dlx.conflicts(g)
    if bad:
        return {"success": False, "message": "Some digits repeat in a row, column or box.", "conflicts": bad}
    if sum(map(bool, sum(g, []))) < 17:   # below 17 clues a puzzle cannot be unique
        note = "Fewer than 17 clues: check for missed digits."
    else:
        note = ""
    sols = dlx.solve(g)
    if not sols:
        return {"success": False, "message": "This puzzle has no solution. Check the digits."}
    return {"success": True, "original": g, "solution": sols[0], "unique": len(sols) == 1, "note": note}

@app.post("/api/validate")
def validate(body: Grid):
    check(body.grid)
    bad = dlx.conflicts(body.grid)
    return {"valid": not bad, "complete": not bad and all(map(all, body.grid)), "conflicts": bad}

for folder in ("css", "js", "assets"):      # expose only the frontend, not backend files
    app.mount(f"/{folder}", StaticFiles(directory=ROOT / folder), name=folder)

@app.get("/")
@app.get("/index.html")
def index():
    return FileResponse(ROOT / "index.html")

@app.get("/result.html")
def result():
    return FileResponse(ROOT / "result.html")
