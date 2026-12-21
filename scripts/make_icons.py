from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parents[1] / "assets"
ROOT.mkdir(exist_ok=True)
FONT = r"C:\Windows\Fonts\arialbd.ttf"
GREEN = "#116b52"

def draw_mark(size: int, transparent: bool = False) -> Image.Image:
    image = Image.new("RGBA", (size, size), (0, 0, 0, 0) if transparent else GREEN)
    pen = ImageDraw.Draw(image)
    if transparent:
        margin = round(size * 0.15)
        pen.rounded_rectangle((margin, margin, size - margin, size - margin), radius=round(size * 0.17), fill=GREEN)
    font = ImageFont.truetype(FONT, round(size * 0.58))
    bbox = pen.textbbox((0, 0), "P", font=font)
    x = (size - (bbox[2] - bbox[0])) / 2 - bbox[0]
    y = (size - (bbox[3] - bbox[1])) / 2 - bbox[1] - size * 0.015
    pen.text((x, y), "P", fill="white", font=font)
    return image

draw_mark(1024).save(ROOT / "icon.png")
draw_mark(1024, True).save(ROOT / "android-icon-foreground.png")
Image.new("RGBA", (1024, 1024), "#f7f5ef").save(ROOT / "android-icon-background.png")
draw_mark(1024, True).save(ROOT / "android-icon-monochrome.png")
draw_mark(512, True).save(ROOT / "splash-icon.png")
draw_mark(64).save(ROOT / "favicon.png")
