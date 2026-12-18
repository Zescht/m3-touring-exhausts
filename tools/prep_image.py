"""Turn a shop photo into a site packshot: trim the empty white/transparent border,
add a little air, scale to max 1600 px wide and save as WebP on a white background.

Usage:  python -I tools/prep_image.py <source image> <site/img/name.webp> [--photo]
--photo: the picture is a real photo (not on white); only scale it, don't trim.
"""
import sys
from PIL import Image, ImageChops

src, dst = sys.argv[1], sys.argv[2]
photo = "--photo" in sys.argv
im = Image.open(src)
im.load()
if im.mode in ("RGBA", "LA", "P"):
    im = im.convert("RGBA")
    bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
    bg.alpha_composite(im)
    im = bg
im = im.convert("RGB")

if not photo:
    # everything that is not (near) white counts as content
    diff = ImageChops.difference(im, Image.new("RGB", im.size, (255, 255, 255)))
    mask = diff.convert("L").point(lambda v: 255 if v > 18 else 0)
    box = mask.getbbox()
    if box:
        l, t, r, b = box
        pad = int(max(r - l, b - t) * 0.04)
        canvas = Image.new("RGB", (r - l + 2 * pad, b - t + 2 * pad), (255, 255, 255))
        canvas.paste(im.crop(box), (pad, pad))
        im = canvas

im.thumbnail((1600, 1600), Image.LANCZOS)
im.save(dst, "WEBP", quality=86, method=6)
print(dst, im.size)
