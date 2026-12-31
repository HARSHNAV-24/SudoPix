"""Train the digit CNN (1-9). Default data: digits rendered from system fonts.
  --mnist           also use MNIST (downloads it)
  --custom DIR      also use your own cell crops in DIR/1 ... DIR/9"""
import argparse, glob, random, subprocess
import cv2, numpy as np, tensorflow as tf
from PIL import Image, ImageDraw, ImageFont
from vision import extract_digit

def fonts():
    paths = subprocess.check_output(["fc-list", ":lang=en", "file"], text=True) if _has_fc() else ""
    found = [p.strip().rstrip(":") for p in paths.splitlines()] or glob.glob("C:/Windows/Fonts/*.ttf") + glob.glob("/System/Library/Fonts/**/*.ttf", recursive=True)
    skip = ("symbol", "emoji", "math", "dingbat", "wingding", "webding", "music", "barcode")
    return sorted(p for p in found if p.lower().endswith((".ttf", ".otf")) and not any(s in p.lower() for s in skip))

def _has_fc():
    import shutil
    return shutil.which("fc-list") is not None

def sample(font, digit):
    """One augmented cell, pushed through the same extraction used at run time."""
    bg, ink = random.randint(160, 255), random.randint(0, 90)
    im = Image.new("L", (50, 50), bg)
    ImageDraw.Draw(im).text((25 + random.randint(-3, 3), 25 + random.randint(-3, 3)), str(digit),
                            font=ImageFont.truetype(font, random.randint(26, 40)), fill=ink, anchor="mm")
    a = np.array(im)
    M = cv2.getRotationMatrix2D((25, 25), random.uniform(-8, 8), random.uniform(.9, 1.1))
    a = cv2.warpAffine(a, M, (50, 50), borderValue=bg)
    if random.random() < .4:
        a = cv2.GaussianBlur(a, (3, 3), 0)
    a = np.clip(a + np.random.normal(0, random.uniform(0, 8), a.shape), 0, 255).astype(np.uint8)
    return extract_digit(a)

def render(font_list, n):
    X, y = [], []
    while len(X) < n:
        d = len(X) % 9 + 1
        try:
            s = sample(random.choice(font_list), d)
        except OSError:
            continue
        if s is not None:
            X.append(s); y.append(d - 1)
    return np.array(X)[..., None], np.array(y)

def model():
    L = tf.keras.layers
    return tf.keras.Sequential([
        L.Input((28, 28, 1)),
        L.Conv2D(32, 3, activation="relu"), L.MaxPooling2D(),
        L.Conv2D(64, 3, activation="relu"), L.MaxPooling2D(),
        L.Flatten(), L.Dense(128, activation="relu"), L.Dropout(.4),
        L.Dense(9, activation="softmax")])

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--mnist", action="store_true"); ap.add_argument("--custom")
    args = ap.parse_args()
    random.seed(1); np.random.seed(1); tf.random.set_seed(1)
    f = fonts(); random.shuffle(f)
    if len(f) < 3:
        raise SystemExit("Not enough fonts found.")
    k = max(1, len(f) // 10)              # validation and test use fonts never trained on
    X, y = render(f[2*k:], 27000); Xv, yv = render(f[:k], 2700); Xt, yt = render(f[k:2*k], 2700)
    if args.mnist:
        (a, b), _ = tf.keras.datasets.mnist.load_data()
        X = np.concatenate([X, a[b > 0][..., None] / 255.]); y = np.concatenate([y, b[b > 0] - 1])
    if args.custom:
        for d in range(1, 10):
            for p in glob.glob(f"{args.custom}/{d}/*"):
                s = extract_digit(cv2.resize(cv2.imread(p, 0), (50, 50)))
                if s is not None:
                    X = np.concatenate([X, s[None, ..., None]]); y = np.append(y, d - 1)
    m = model()
    m.compile("adam", "sparse_categorical_crossentropy", metrics=["accuracy"])
    m.fit(X, y, validation_data=(Xv, yv), batch_size=128, epochs=8, verbose=2)
    pred = m.predict(Xt, verbose=0).argmax(1)
    cm = np.zeros((9, 9), int); np.add.at(cm, (yt, pred), 1)
    P = cm.diagonal() / cm.sum(0).clip(1); R = cm.diagonal() / cm.sum(1).clip(1)
    print("TEST accuracy", (pred == yt).mean(), "\nconfusion matrix\n", cm)
    for d in range(9):
        print(f"{d+1}: precision {P[d]:.3f} recall {R[d]:.3f} f1 {2*P[d]*R[d]/max(P[d]+R[d], 1e-9):.3f}")
    m.save("models/sudoku_cnn.keras")
