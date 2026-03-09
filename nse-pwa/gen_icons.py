from PIL import Image, ImageDraw, ImageFont
import os

sizes = [152, 180, 192, 512]
os.makedirs("/home/claude/nse-pwa/public/icons", exist_ok=True)

for size in sizes:
    img = Image.new("RGB", (size, size), "#080b10")
    draw = ImageDraw.Draw(img)

    # Background circle
    margin = size * 0.08
    draw.ellipse([margin, margin, size-margin, size-margin], fill="#0d1520")

    # Accent bar (chart bars visual)
    cx = size // 2
    bar_w = max(4, size // 16)
    bar_gap = max(3, size // 20)
    bars = [0.45, 0.65, 0.85, 0.55, 0.75]
    total_w = len(bars) * bar_w + (len(bars)-1) * bar_gap
    start_x = cx - total_w // 2
    base_y = int(size * 0.72)

    for i, h in enumerate(bars):
        bx = start_x + i * (bar_w + bar_gap)
        bh = int(size * 0.38 * h)
        color = "#00d4aa" if i in [2, 4] else "#1a3a4a"
        draw.rounded_rectangle([bx, base_y - bh, bx + bar_w, base_y], radius=max(1, bar_w//3), fill=color)

    # "N" text
    font_size = max(12, size // 5)
    try:
        font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", font_size)
    except:
        font = ImageFont.load_default()

    text = "NSE"
    bbox = draw.textbbox((0,0), text, font=font)
    tw = bbox[2] - bbox[0]
    th = bbox[3] - bbox[1]
    draw.text((cx - tw//2, int(size*0.22) - th//2), text, fill="#00d4aa", font=font)

    img.save(f"/home/claude/nse-pwa/public/icons/icon-{size}.png")
    print(f"Created icon-{size}.png")

# Splash screen
splash = Image.new("RGB", (1242, 2688), "#080b10")
draw = ImageDraw.Draw(splash)
cx, cy = 621, 1344

# Large icon in center
r = 160
draw.ellipse([cx-r, cy-r-80, cx+r, cy+r-80], fill="#0d1520")

# Bars
bar_w, bar_gap = 28, 16
bars = [0.4, 0.6, 0.85, 0.5, 0.7]
total_w = len(bars)*bar_w + (len(bars)-1)*bar_gap
start_x = cx - total_w//2
base_y = cy - 80 + r - 30

for i, h in enumerate(bars):
    bx = start_x + i*(bar_w+bar_gap)
    bh = int(200*h)
    col = "#00d4aa" if i in [2,4] else "#1a3a4a"
    draw.rounded_rectangle([bx, base_y-bh, bx+bar_w, base_y], radius=6, fill=col)

try:
    f_big = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", 72)
    f_sub = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf", 32)
except:
    f_big = ImageFont.load_default()
    f_sub = f_big

draw.text((cx, cy+120), "NSE Pulse", fill="#e8f0fc", font=f_big, anchor="mm")
draw.text((cx, cy+185), "Daily Market Breadth Report", fill="#3a4a5a", font=f_sub, anchor="mm")
splash.save("/home/claude/nse-pwa/public/icons/splash.png")
print("Created splash.png")
