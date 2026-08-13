import os
import struct
import zlib

def make_png(width, height, color):
    # Color RGBA tuple e.g. (37, 99, 235, 255)
    r, g, b, a = color
    
    # PNG Header
    png_header = b'\x89PNG\r\n\x1a\n'
    
    # IHDR Chunk
    ihdr_data = struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0)
    ihdr_crc = zlib.crc32(b'IHDR' + ihdr_data) & 0xffffffff
    ihdr_chunk = struct.pack('>I', len(ihdr_data)) + b'IHDR' + ihdr_data + struct.pack('>I', ihdr_crc)
    
    # IDAT Chunk (Raw pixels: filter type 0 + RGBA per pixel)
    raw_rows = []
    for y in range(height):
        row = b'\x00'  # Filter type 0
        for x in range(width):
            # Draw rounded shield-like border shape
            margin = int(width * 0.1)
            if margin <= x < (width - margin) and margin <= y < (height - margin):
                row += bytes([r, g, b, a])
            else:
                row += bytes([0, 0, 0, 0])
        raw_rows.append(row)
    
    compressed = zlib.compress(b''.join(raw_rows))
    idat_crc = zlib.crc32(b'IDAT' + compressed) & 0xffffffff
    idat_chunk = struct.pack('>I', len(compressed)) + b'IDAT' + compressed + struct.pack('>I', idat_crc)
    
    # IEND Chunk
    iend_crc = zlib.crc32(b'IEND') & 0xffffffff
    iend_chunk = struct.pack('>I', 0) + b'IEND' + struct.pack('>I', iend_crc)
    
    return png_header + ihdr_chunk + idat_chunk + iend_chunk

def main():
    icons_dir = r"C:\Users\ragulananthi\.gemini\antigravity\scratch\PhishGuardFinal\browser-extension\icons"
    os.makedirs(icons_dir, exist_ok=True)
    
    sizes = [16, 32, 48, 128]
    blue = (37, 99, 235, 255)
    
    for s in sizes:
        png_bytes = make_png(s, s, blue)
        path = os.path.join(icons_dir, f"icon{s}.png")
        with open(path, "wb") as f:
            f.write(png_bytes)
        print(f"Generated {path}")

if __name__ == "__main__":
    main()
