# Упаковка: python3 tools/pack.py сырые own  -> картинки webp для игры. Данные лежат четырьмя серыми четвертями: серое не теряет резкости при сжатии
# python3 tools/pack.py tiles сканы own     -> бесшовные куски кожи и ткани из сканов Poly Haven (CC0)
import sys, struct, os, glob
import numpy as np
from PIL import Image
Image.MAX_IMAGE_PIXELS = None
quad = lambda a, b, c, d: Image.fromarray(np.vstack([np.hstack([a, b]), np.hstack([c, d])]).clip(0, 255).astype(np.uint8), 'L')
if sys.argv[1] == 'tiles':
    src, out = sys.argv[2:4]
    def seamless(im, n, e, x, y):
        a = im[y:y + n + e, x:x + n + e].astype(float); r = a[:n, :n].copy(); w = (np.arange(e) + .5) / e; w = w * w * (3 - 2 * w); w = w[:, None] if a.ndim == 2 else w[:, None, None]
        r[:e] = r[:e] * w + a[n:n + e, :n] * (1 - w); c = a[:n + e, n:n + e].copy(); c2 = c[:n]; c2[:e] = c2[:e] * w + c[n:n + e] * (1 - w); w1 = np.moveaxis(w, 0, 1); r[:, :e] = r[:, :e] * w1 + c2 * (1 - w1); return r
    for name, x, y in (('leather', 700, 900), ('linen', 300, 300), ('wool', 300, 300), ('knit', 300, 300)):
        L = lambda k: np.asarray(Image.open(f'{src}/{name}_{k}.jpg').convert('RGB' if k != 'r' else 'L')); n, e = 512, 96
        c = seamless(L('c') @ np.array([.3, .59, .11]), n, e, x, y); N = seamless(L('n'), n, e, x, y); r = seamless(L('r').astype(float), n, e, x, y)
        c = 127.5 + (c - c.mean()) / (c.std() + 1e-6) * 34; nx = N[:, :, 0] - N[:, :, 0].mean() + 127.5; ny = 127.5 - (N[:, :, 1] - N[:, :, 1].mean()); r = 127.5 + (r - r.mean()) / (r.std() + 1e-6) * 34
        print(name, 'наклон', round((nx.std() + ny.std()) / 255, 3)); quad(nx, ny, c, r).save(f'{out}/t-{name}.webp', quality=82, method=6)
else:
    src, out = sys.argv[1:3]
    for f in sorted(glob.glob(src + '/*.raw')):
        b = open(f, 'rb').read(); W, H = struct.unpack('<II', b[:8]); c = np.frombuffer(b, np.uint8, W * H * 3, 8).reshape(H, W, 3); d = np.frombuffer(b, np.uint8, W * H * 4, 8 + W * H * 3).reshape(H, W, 4); k = os.path.basename(f)[:-4]
        Image.fromarray(c).save(f'{out}/{k}-c.webp', quality=86, method=6); quad(d[:, :, 0], d[:, :, 1], d[:, :, 2], d[:, :, 3]).save(f'{out}/{k}-d.webp', quality=84, method=6)
print({os.path.basename(p): os.path.getsize(p) // 1024 for p in sorted(glob.glob(out + '/*.webp'))})
