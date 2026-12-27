"""Red-grades fest photos for the hero, day frames, club block and spotlight, so mixed stage lighting fits the C&D palette.
Usage: python3 scripts/grade-photos.py <source> <output.webp> <width> <height> [centre-x 0..1] [centre-y 0..1]
Shadows #090909, mids deep red, highlights film white. Gallery photos stay in natural colour. Keep originals outside the repo."""
import sys
from PIL import Image, ImageOps

src, out, w, h = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
cx, cy = (float(v) for v in (sys.argv[5:7] + ['.5', '.5'])[:2])
img = ImageOps.exif_transpose(Image.open(src)).convert('L')
img = ImageOps.fit(img, (w, h), Image.LANCZOS, centering=(cx, cy))
img = ImageOps.autocontrast(img, cutoff=(1, 0.5))
ImageOps.colorize(img, '#090909', '#F2EFE8', mid='#8A1A20', midpoint=110).save(out, 'WEBP', quality=78)
