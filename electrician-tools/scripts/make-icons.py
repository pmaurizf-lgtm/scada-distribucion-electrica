"""Iconos PWA: rayo ámbar sobre círculo, fondo azul marino. Solo biblioteca estándar."""

import struct
import zlib
from pathlib import Path

BOLT = [(0.55, 0.16), (0.34, 0.50), (0.48, 0.50), (0.40, 0.84), (0.70, 0.44), (0.52, 0.44)]


def inside(x: float, y: float, poly: list[tuple[float, float]]) -> bool:
    hit = False
    j = len(poly) - 1
    for i, (xi, yi) in enumerate(poly):
        xj, yj = poly[j]
        if (yi > y) != (yj > y) and x < (xj - xi) * (y - yi) / (yj - yi) + xi:
            hit = not hit
        j = i
    return hit


def paint(x: int, y: int, size: int) -> bytes:
    nx = (x + 0.5) / size
    ny = (y + 0.5) / size
    navy = bytes((16, 32, 51, 255))
    amber = bytes((240, 180, 41, 255))
    dx, dy = nx - 0.5, ny - 0.5
    on_disc = dx * dx + dy * dy <= 0.36 * 0.36
    poly = [(px * size, py * size) for px, py in BOLT]
    if inside(x + 0.5, y + 0.5, poly):
        return navy if on_disc else amber
    return amber if on_disc else navy


def write_png(path: Path, size: int) -> None:
    rows = []
    for y in range(size):
        row = bytearray([0])
        for x in range(size):
            row.extend(paint(x, y, size))
        rows.append(bytes(row))
    raw = b"".join(rows)

    def chunk(tag: bytes, data: bytes) -> bytes:
        return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)

    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    path.write_bytes(png)


if __name__ == "__main__":
    public = Path(__file__).resolve().parents[1] / "public"
    write_png(public / "pwa-192.png", 192)
    write_png(public / "pwa-512.png", 512)
