"""Turns the renders into the web images the store uses.

    python scripts/bottles/export.py RENDER_DIR      (needs pillow)
"""
import glob
import os
import sys
from multiprocessing import Pool

from PIL import Image

src = sys.argv[1]
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "..", "public")
os.makedirs(f"{root}/bottles", exist_ok=True)

for path in sorted(glob.glob(f"{src}/*-75.png") + glob.glob(f"{src}/*-15.png")):
    name = os.path.splitext(os.path.basename(path))[0]
    im = Image.open(path).convert("RGBA").resize((880, 1348), Image.LANCZOS)
    im.save(f"{root}/bottles/{name}.webp", quality=88, method=int(os.environ.get("WEBP_METHOD", 6)))
    im.resize((440, 674), Image.LANCZOS).save(f"{root}/bottles/{name}-440.webp", quality=86, method=int(os.environ.get("WEBP_METHOD", 6)))

for path in sorted(glob.glob(f"{src}/splash-*.png")):
    os.makedirs(f"{root}/splash", exist_ok=True)
    slug = os.path.basename(path)[7:-4]
    im = Image.open(path).convert("RGBA")
    for w in (1600, 800):
        im.resize((w, round(w * im.height / im.width)), Image.LANCZOS).save(f"{root}/splash/{slug}-{w}.webp", quality=80, alpha_quality=80, method=int(os.environ.get("WEBP_METHOD", 6)))

# The scroll scene: numbered without gaps, for wide screens and for phones.
def scroll_frame(job):
    i, path = job
    im = Image.open(path).convert("RGBA")
    for name, w in (("wide", 1440), ("tall", 560)):
        os.makedirs(f"{root}/explosion/{name}", exist_ok=True)
        left = (im.width - w) // 2
        im.crop((left, 0, left + w, im.height)).save(f"{root}/explosion/{name}/{i:02d}.webp", quality=45, alpha_quality=40, method=int(os.environ.get("WEBP_METHOD", 6)))


with Pool() as pool:
    pool.map(scroll_frame, enumerate(sorted(glob.glob(f"{src}/f[0-9][0-9][0-9].png"))))

scene = f"{src}/collection.png"
if os.path.exists(scene):
    im = Image.open(scene).convert("RGB")
    im.resize((2200, 900), Image.LANCZOS).save(f"{root}/collection-2200.webp", quality=84, method=int(os.environ.get("WEBP_METHOD", 6)))
    im.resize((1100, 450), Image.LANCZOS).save(f"{root}/collection-1100.webp", quality=84, method=int(os.environ.get("WEBP_METHOD", 6)))
    # Link preview for social media and chat apps.
    w = int(im.height * 1200 / 630)
    left = (im.width - w) // 2
    im.crop((left, 0, left + w, im.height)).resize((1200, 630), Image.LANCZOS).save(f"{root}/collection-og.jpg", quality=86)
