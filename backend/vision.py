"""Photo -> top-down grid -> 81 cells -> 28x28 digit images."""
import cv2
import numpy as np

SIDE, CELL = 450, 50

def decode(data):
    img = cv2.imdecode(np.frombuffer(data, np.uint8), cv2.IMREAD_GRAYSCALE)
    if img is None:
        raise ValueError("That file is not a readable image.")
    if min(img.shape) < 150:
        raise ValueError("The image is too small. Please use a sharper photo.")
    scale = min(1, 1600 / max(img.shape))
    return cv2.resize(img, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)

def threshold(gray):
    blur = cv2.GaussianBlur(gray, (5, 5), 0)
    return cv2.adaptiveThreshold(blur, 255, cv2.ADAPTIVE_THRESH_GAUSSIAN_C, cv2.THRESH_BINARY_INV, 31, 10)

def warp_grid(gray):
    contours, _ = cv2.findContours(threshold(gray), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    for c in sorted(contours, key=cv2.contourArea, reverse=True)[:5]:
        if cv2.contourArea(c) < 0.15 * gray.size:
            break
        quad = cv2.approxPolyDP(c, 0.02 * cv2.arcLength(c, True), True)
        if len(quad) != 4 or not cv2.isContourConvex(quad):
            continue
        p = quad.reshape(4, 2).astype(np.float32)
        s, d = p.sum(1), p[:, 1] - p[:, 0]
        src = np.float32([p[s.argmin()], p[d.argmin()], p[s.argmax()], p[d.argmax()]])
        dst = np.float32([[0, 0], [SIDE, 0], [SIDE, SIDE], [0, SIDE]])
        return cv2.warpPerspective(gray, cv2.getPerspectiveTransform(src, dst), (SIDE, SIDE))
    raise ValueError("No Sudoku grid found. Keep all four corners visible and the photo well lit.")

def normalise(mask):
    """Centre a white-on-black digit in 28x28 (shared by training and inference)."""
    x, y, w, h = cv2.boundingRect(mask)
    s = 20 / max(w, h)
    d = cv2.resize(mask[y:y+h, x:x+w], (max(1, round(w*s)), max(1, round(h*s))), interpolation=cv2.INTER_AREA)
    out = np.zeros((28, 28), np.uint8)
    top, left = (28 - d.shape[0]) // 2, (28 - d.shape[1]) // 2
    out[top:top+d.shape[0], left:left+d.shape[1]] = d
    return out.astype(np.float32) / 255

def extract_digit(cell):
    """Return the 28x28 digit in a 50x50 grey cell, or None if the cell is blank."""
    if cell.std() < 12:
        return None
    _, b = cv2.threshold(cell, 0, 255, cv2.THRESH_BINARY_INV + cv2.THRESH_OTSU)
    b = b[5:-5, 5:-5]                       # drop grid lines
    n, labels, stats, centres = cv2.connectedComponentsWithStats(b)
    good = [i for i in range(1, n) if stats[i, 3] >= 14 and stats[i, 4] >= 30
            and 8 < centres[i][0] < 32 and 8 < centres[i][1] < 32]
    if not good:
        return None
    best = max(good, key=lambda i: stats[i, 4])
    return normalise(np.uint8(labels == best) * 255)

def cells(grid_img):
    for r in range(9):
        for c in range(9):
            d = extract_digit(grid_img[r*CELL:(r+1)*CELL, c*CELL:(c+1)*CELL])
            if d is not None:
                yield r, c, d
