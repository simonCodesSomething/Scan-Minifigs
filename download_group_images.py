"""Download candidate Brickset complete-set images for local review.
Requires Pillow. Run: python download_group_images.py
Verify image contents and reuse permissions before publishing.
"""
from pathlib import Path
from urllib.request import Request, urlopen
from io import BytesIO
from PIL import Image

SETS = {
    '71045': 'series-25', '71046': 'series-26',
    '71047': 'dnd-2024', '71048': 'series-27',
    '71049': 'series-f1-2025', '71050': 'spiderverse-2025',
    '71051': 'series-28', '71052': 'series-29',
    '71053': 'shrek-2026', '71054': 'series-30',
}
output = Path(__file__).resolve().parent / 'group-images'
output.mkdir(exist_ok=True)
for number, name in SETS.items():
    target = output / (name + '.webp')
    if target.exists():
        print(f'SKIP {target.name}: already exists')
        continue
    url = f'https://images.brickset.com/sets/images/{number}-13.jpg'
    try:
        with urlopen(Request(url, headers={'User-Agent': 'Scan-Minifigs image retrieval/1.0'}), timeout=20) as response:
            data = response.read(20 * 1024 * 1024 + 1)
        if len(data) > 20 * 1024 * 1024:
            raise ValueError('Image exceeds 20 MB')
        with Image.open(BytesIO(data)) as source:
            source.load()
            if min(source.size) < 100:
                raise ValueError('Image too small; possible placeholder')
            img = source.convert('RGBA' if 'A' in source.getbands() else 'RGB')
            img.thumbnail((1600, 1600), Image.Resampling.LANCZOS)
            img.save(target, 'WEBP', quality=90, method=6)
        print(f'OK {target.name} ({img.width}x{img.height}) — review image manually')
    except Exception as error:
        print(f'FAILED {number}: {error}; see https://brickset.com/sets/{number}-13')
print(f'Images saved to {output}. Check each image before uploading.')
