"""Raw pixels to a picture; seen from outside, the lodge stands before the white page with its golden rays (src/style.css)."""
import math, os, sys
import numpy as np
from PIL import Image
raw, w, h, out, mode = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), sys.argv[4], sys.argv[5]
a = np.fromfile(raw, np.uint8).reshape(h, w, 4).astype(np.float32) / 255
if mode == 'rays':
    y, x = np.mgrid[0:h, 0:w]; dx, dy = (x - w * .5) / w, (y - h * .45) / w; r = np.hypot(dx, dy); d = (np.degrees(np.arctan2(dx, -dy)) - 8) % 36
    s = np.interp(d, [0, 3, 7, 11, 13, 19, 22, 24, 36], [0, .46, 0, 0, .33, 0, .38, 0, 0]) * np.interp(r, [.07, .25, .48], [1, .65, 0])
    bg = np.ones((h, w, 3), np.float32); gold = np.array([.95, .74, .26], np.float32); g = np.interp(r, [0, .15, .36], [.62, .34, 0])[..., None]
    bg = bg * (1 - g) + np.array([1, .84, .46]) * g; bg = bg * (1 - s[..., None]) + gold * s[..., None]
    a[..., :3] = a[..., :3] * a[..., 3:] + bg * (1 - a[..., 3:])
Image.fromarray((np.clip(a[..., :3], 0, 1) * 255 + .5).astype(np.uint8)).resize((w // 2, h // 2), Image.LANCZOS).save(out); os.remove(raw)
