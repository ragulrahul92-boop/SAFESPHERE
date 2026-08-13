import os
from PIL import Image, ImageDraw

def create_shield_icon(size):
    # Create image with transparent background
    img = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    
    # Padding
    pad = int(size * 0.08)
    w = size - 2 * pad
    h = size - 2 * pad
    
    # Shield points
    cx = size / 2.0
    top = pad
    bottom = size - pad
    left = pad
    right = size - pad
    mid_y = pad + h * 0.45
    
    shield_pts = [
        (cx, top),
        (right, top + h * 0.15),
        (right, mid_y),
        (cx, bottom),
        (left, mid_y),
        (left, top + h * 0.15)
    ]
    
    # Draw Shield background (#2563EB - Royal Blue)
    draw.polygon(shield_pts, fill=(37, 99, 235, 255))
    
    # Draw Shield border
    draw.polygon(shield_pts, outline=(29, 78, 216, 255), width=max(1, int(size * 0.04)))
    
    # Draw Checkmark in white
    chk_pts = [
        (cx - w * 0.22, mid_y - h * 0.05),
        (cx - w * 0.05, mid_y + h * 0.12),
        (cx + w * 0.25, mid_y - h * 0.18)
    ]
    draw.line(chk_pts, fill=(255, 255, 255, 255), width=max(2, int(size * 0.1)))
    
    return img

def main():
    icons_dir = r"C:\Users\ragulananthi\.gemini\antigravity\scratch\PhishGuardFinal\browser-extension\icons"
    os.makedirs(icons_dir, exist_ok=True)
    
    sizes = [16, 32, 48, 128]
    for s in sizes:
        img = create_shield_icon(s)
        path = os.path.join(icons_dir, f"icon{s}.png")
        img.save(path, 'PNG')
        print(f"Generated {path}")

if __name__ == "__main__":
    main()
