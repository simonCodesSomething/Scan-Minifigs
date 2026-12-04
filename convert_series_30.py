from pathlib import Path
from PIL import Image, ImageOps

FOLDER = Path(__file__).resolve().parent / "series_30"
QUALITY = 90
SUPPORTED_FORMATS = {".png", ".jpg", ".jpeg"}

converted = 0
failed = 0

if not FOLDER.is_dir():
    raise SystemExit(f"Folder not found: {FOLDER}")

for file in sorted(FOLDER.iterdir()):
    if not file.is_file():
        continue
    if file.suffix.lower() not in SUPPORTED_FORMATS:
        continue

    output = file.with_suffix(".webp")

    try:
        with Image.open(file) as img:
            img = ImageOps.exif_transpose(img)
            has_transparency = (
                "A" in img.getbands() or "transparency" in img.info
            )
            img = img.convert("RGBA" if has_transparency else "RGB")
            img.save(output, "WEBP", quality=QUALITY, method=6)

        original_size = file.stat().st_size
        new_size = output.stat().st_size
        savings = (1 - new_size / original_size) * 100
        print(f"Converted: {file.name} -> {output.name} ({savings:.1f}% smaller)")
        converted += 1
    except Exception as error:
        print(f"Failed: {file.name} - {error}")
        failed += 1

print("\nConversion complete!")
print(f"Converted: {converted}")
print(f"Failed: {failed}")
