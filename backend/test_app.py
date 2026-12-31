import time
import cv2, numpy as np, pytest
from fastapi.testclient import TestClient
import dlx
from main import app

api = TestClient(app)
def parse(s): return [[int(s[r*9+c]) for c in range(9)] for r in range(9)]
EASY = parse("530070000600195000098000060800060003400803001700020006060000280000419005000080079")
HARD = parse("800000000003600000070090200050007000000045700000100030001000068008500010090000400")

def valid(sol, puzzle):
    units = sol + [list(c) for c in zip(*sol)] + [[sol[r+i][c+j] for i in range(3) for j in range(3)] for r in (0, 3, 6) for c in (0, 3, 6)]
    return all(sorted(u) == list(range(1, 10)) for u in units) and all(puzzle[r][c] in (0, sol[r][c]) for r in range(9) for c in range(9))

@pytest.mark.parametrize("p", [EASY, HARD])
def test_unique(p):
    s = dlx.solve(p)
    assert len(s) == 1 and valid(s[0], p)

def test_nearly_complete():
    g = dlx.solve(EASY)[0]; g[0][0] = 0
    assert len(dlx.solve(g)) == 1

def test_invalid_unsolvable_multiple():
    bad = [r[:] for r in EASY]; bad[0][2] = 5
    assert dlx.conflicts(bad) and dlx.solve(bad) == []
    stuck = [[0]*9 for _ in range(9)]
    stuck[0] = [1, 2, 3, 4, 5, 6, 7, 8, 0]; stuck[1][8] = 9
    assert dlx.solve(stuck) == []
    assert len(dlx.solve([[0]*9 for _ in range(9)])) == 2

def picture(p, kind):
    im = np.full((600, 600), 255, np.uint8)
    for i in range(10):
        w = 5 if i % 3 == 0 else 2
        cv2.line(im, (30+i*60, 30), (30+i*60, 570), 0, w); cv2.line(im, (30, 30+i*60), (570, 30+i*60), 0, w)
    for r in range(9):
        for c in range(9):
            if p[r][c]:
                cv2.putText(im, str(p[r][c]), (48+c*60, 74+r*60), cv2.FONT_HERSHEY_SIMPLEX, 1.3, 0, 3, cv2.LINE_AA)
    corners = np.float32([[0, 0], [600, 0], [600, 600], [0, 600]])
    if kind == "rotated":
        im = cv2.warpAffine(im, cv2.getRotationMatrix2D((300, 300), 9, .9), (600, 600), borderValue=255)
    if kind == "perspective":
        M = cv2.getPerspectiveTransform(corners, np.float32([[50, 30], [560, 60], [590, 570], [10, 540]]))
        im = cv2.warpPerspective(im, M, (600, 600), borderValue=255)
    if kind == "dark":
        im = (im * .35).astype(np.uint8)
    if kind == "blur":
        im = cv2.GaussianBlur(im, (7, 7), 0)
    return cv2.imencode(".png", im)[1].tobytes()

@pytest.mark.parametrize("kind", ["clean", "rotated", "perspective", "dark", "blur"])
def test_image_to_solution(kind):
    res = api.post("/api/recognize", files={"image": ("p.png", picture(EASY, kind), "image/png")})
    assert res.status_code == 200, res.text
    assert res.json()["grid"] == EASY
    t = time.perf_counter()
    out = api.post("/api/solve", json={"grid": res.json()["grid"]}).json()
    print(kind, "recognize", res.json()["ms"], "ms; solve", round((time.perf_counter()-t)*1000), "ms")
    assert out["success"] and out["unique"] and valid(out["solution"], EASY)

def test_errors_and_pages():
    assert api.post("/api/recognize", files={"image": ("a.png", b"nope", "image/png")}).status_code == 415
    blank = cv2.imencode(".png", np.full((400, 400), 255, np.uint8))[1].tobytes()
    assert api.post("/api/recognize", files={"image": ("a.png", blank, "image/png")}).status_code == 422
    assert api.post("/api/solve", json={"grid": [[1]]}).status_code == 422
    for url in ("/", "/result.html", "/js/api.js"):
        assert api.get(url).status_code == 200
    assert api.get("/backend/main.py").status_code == 404
