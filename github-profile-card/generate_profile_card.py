"""Generate tallamSai's animated GitHub profile card from GitHub data only."""

from __future__ import annotations

import json
import math
import os
import re
import urllib.parse
import urllib.request
from datetime import date, timedelta
from pathlib import Path

from PIL import Image, ImageDraw


USERNAME = os.environ.get("GITHUB_USERNAME", "tallamSai")
ROOT = Path(__file__).resolve().parent
ASSETS = ROOT / "assets"
GIF_PATH = ASSETS / "pixel-profile-card.gif"
PREVIEW_PATH = ASSETS / "pixel-profile-card-preview.png"
STATS_PATH = ASSETS / "profile-stats.json"
SCENERY_PATH = ASSETS / "pixel-meadow-background.png"

LOGICAL_SIZE = (320, 100)
OUTPUT_SIZE = (960, 300)
FRAME_COUNT = 24
FRAME_DURATION_MS = 140

COLORS = {
    "sky": "#66aaa1",
    "sky_light": "#72b5a8",
    "cloud": "#9aa59d",
    "cloud_shadow": "#82928d",
    "mountain_far": "#718b87",
    "mountain": "#536f6c",
    "snow": "#aabcb5",
    "mountain_dark": "#445f5e",
    "mountain_deep": "#354f50",
    "field_far": "#667c33",
    "field": "#7f963a",
    "field_light": "#91a746",
    "grass_dark": "#173f35",
    "grass": "#27584a",
    "leaf": "#3c6b45",
    "flower_white": "#bdc8b7",
    "flower_yellow": "#d1c142",
    "flower_purple": "#73569d",
    "rock": "#57545a",
    "rock_light": "#6d686a",
    "rock_dark": "#45464c",
    "wood": "#675139",
    "wood_light": "#856b46",
    "text": "#f2f1da",
    "text_shadow": "#31544c",
    "accent": "#71db8b",
    "accent_shadow": "#2d7859",
    "bird": "#8d6d70",
    "hood": "#202432",
    "hood_light": "#3a4156",
    "void": "#080a0d",
    "cloak": "#1b2330",
    "cloak_light": "#344359",
    "cloak_edge": "#101722",
    "glint": "#85f0d5",
}


# A tiny original 5x7 bitmap alphabet keeps every character on the pixel grid.
FONT = {
    " ": ["00000"] * 7,
    "@": ["01110", "10001", "10111", "10101", "10111", "10000", "01110"],
    "(": ["00110", "01000", "10000", "10000", "10000", "01000", "00110"],
    ")": ["01100", "00010", "00001", "00001", "00001", "00010", "01100"],
    "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
    "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
    "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
    "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
    "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "G": ["01111", "10000", "10000", "10111", "10001", "10001", "01111"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
    "J": ["00111", "00010", "00010", "00010", "10010", "10010", "01100"],
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
    "W": ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
    "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
    "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
    "a": ["00000", "00000", "01110", "00001", "01111", "10001", "01111"],
    "i": ["00100", "00000", "01100", "00100", "00100", "00100", "01110"],
    "l": ["01100", "00100", "00100", "00100", "00100", "00100", "01110"],
    "m": ["00000", "00000", "11010", "10101", "10101", "10101", "10101"],
    "t": ["00100", "00100", "11110", "00100", "00100", "00101", "00010"],
}


def github_request(url: str, *, accept: str = "application/vnd.github+json") -> bytes:
    headers = {"Accept": accept, "User-Agent": "tallamSai-pixel-profile-card"}
    token = os.environ.get("GH_TOKEN") or os.environ.get("GITHUB_TOKEN")
    if token and url.startswith("https://api.github.com/"):
        headers["Authorization"] = f"Bearer {token}"
    with urllib.request.urlopen(urllib.request.Request(url, headers=headers), timeout=30) as response:
        return response.read()


def github_json(url: str) -> dict | list:
    return json.loads(github_request(url).decode("utf-8"))


def search_count(query: str, endpoint: str) -> int:
    encoded = urllib.parse.quote(query)
    payload = github_json(f"https://api.github.com/search/{endpoint}?q={encoded}&per_page=1")
    return int(payload["total_count"])


def contribution_levels(username: str, year: int) -> dict[date, int]:
    url = f"https://github.com/users/{username}/contributions?from={year}-01-01&to={year}-12-31"
    html = github_request(url, accept="text/html").decode("utf-8")
    pairs = re.findall(r'data-date="(\d{4}-\d{2}-\d{2})"[^>]+data-level="([0-4])"', html)
    return {date.fromisoformat(day): int(level) for day, level in pairs}


def current_streak(levels: dict[date, int], today: date) -> int:
    cursor = today
    # GitHub streak cards conventionally keep yesterday's streak alive until today ends.
    if levels.get(cursor, 0) == 0:
        cursor -= timedelta(days=1)
    streak = 0
    while levels.get(cursor, 0) > 0:
        streak += 1
        cursor -= timedelta(days=1)
    return streak


def calculate_rank(stats: dict[str, int]) -> str:
    score = (
        stats["commits_last_year"]
        + stats["pull_requests"] * 8
        + stats["stars"] * 6
        + min(stats["streak"], 30) * 3
        + stats["public_repos"] * 2
    )
    for threshold, grade in ((500, "S"), (250, "A+"), (120, "A"), (80, "A-"), (50, "B+"), (25, "B")):
        if score >= threshold:
            return grade
    return "C"


def fetch_stats(username: str) -> dict[str, int | str]:
    today = date.today()
    user = github_json(f"https://api.github.com/users/{username}")
    repos: list[dict] = []
    page = 1
    while True:
        batch = github_json(f"https://api.github.com/users/{username}/repos?per_page=100&page={page}")
        if not batch:
            break
        repos.extend(batch)
        if len(batch) < 100:
            break
        page += 1

    since = (today - timedelta(days=365)).isoformat()
    levels = contribution_levels(username, today.year - 1)
    levels.update(contribution_levels(username, today.year))
    stats: dict[str, int | str] = {
        "username": str(user["login"]),
        "commits_last_year": search_count(f"author:{username} committer-date:>={since}", "commits"),
        "pull_requests": search_count(f"type:pr author:{username}", "issues"),
        "stars": sum(int(repo.get("stargazers_count", 0)) for repo in repos if not repo.get("fork")),
        "streak": current_streak(levels, today),
        "public_repos": int(user["public_repos"]),
        "generated_on": today.isoformat(),
    }
    stats["rank"] = calculate_rank(stats)  # type: ignore[arg-type]
    return stats


def load_stats() -> dict[str, int | str]:
    try:
        stats = fetch_stats(USERNAME)
        ASSETS.mkdir(parents=True, exist_ok=True)
        STATS_PATH.write_text(json.dumps(stats, indent=2) + "\n", encoding="utf-8")
        return stats
    except Exception as error:
        if STATS_PATH.exists():
            print(f"GitHub refresh failed ({error}); rendering cached stats.")
            return json.loads(STATS_PATH.read_text(encoding="utf-8"))
        raise


def pixel_text(draw: ImageDraw.ImageDraw, xy: tuple[int, int], text: str, fill: str, *, shadow: str | None = None) -> None:
    x, y = xy
    normalized = text
    if shadow:
        pixel_text(draw, (x + 1, y + 1), normalized, shadow)
    cursor = x
    for character in normalized:
        glyph = FONT.get(character, FONT.get(character.upper(), FONT[" "]))
        for row, bits in enumerate(glyph):
            for column, bit in enumerate(bits):
                if bit == "1":
                    draw.point((cursor + column, y + row), fill=fill)
        cursor += 6


def draw_boulder(draw: ImageDraw.ImageDraw, x: int, y: int, width: int, height: int, *, purple: bool = False) -> None:
    base = "#555069" if purple else COLORS["rock"]
    light = "#68627a" if purple else COLORS["rock_light"]
    dark = "#3f4050" if purple else COLORS["rock_dark"]
    draw.polygon(
        [(x + 2, y), (x + width - 3, y), (x + width, y + 3), (x + width - 1, y + height - 2),
         (x + width - 4, y + height), (x + 2, y + height), (x, y + height - 3), (x, y + 3)],
        fill=base,
    )
    draw.polygon([(x + 2, y), (x + width - 3, y), (x + width - 1, y + 3), (x + 4, y + 3)], fill=light)
    draw.polygon([(x, y + 4), (x + 3, y + 3), (x + 3, y + height - 1), (x + 1, y + height - 2)], fill=dark)
    draw.line((x + width - 3, y + 4, x + width - 4, y + height - 2), fill=dark)
    draw.point((x + 4, y + 2), fill="#858078")


def draw_field_flower(draw: ImageDraw.ImageDraw, x: int, y: int, color: str, sway: int, *, large: bool = False) -> None:
    stem_x = x + sway
    draw.line((x, y + 2, stem_x, 98), fill=COLORS["grass"], width=1)
    if large:
        draw.rectangle((x - 3, y, x + 3, y + 1), fill=color)
        draw.rectangle((x - 1, y - 2, x + 1, y + 3), fill=color)
        draw.point((x, y), fill="#796038")
        draw.point((x - 2, y - 1), fill=color)
        draw.point((x + 2, y - 1), fill=color)
    else:
        draw.rectangle((x - 2, y, x + 2, y + 1), fill=color)
        draw.rectangle((x - 1, y - 1, x + 1, y + 2), fill=color)
        draw.point((x, y), fill="#796038")


def draw_background(canvas: Image.Image, draw: ImageDraw.ImageDraw, frame: int) -> None:
    if SCENERY_PATH.exists():
        with Image.open(SCENERY_PATH) as source:
            canvas.alpha_composite(source.convert("RGBA"))

        # A quiet glass-like pixel panel protects text contrast without hiding the landscape.
        veil = Image.new("RGBA", LOGICAL_SIZE, (0, 0, 0, 0))
        veil_draw = ImageDraw.Draw(veil)
        veil_draw.rounded_rectangle((5, 5, 181, 87), radius=5, fill=(10, 37, 44, 72), outline=(167, 222, 204, 62), width=1)
        veil_draw.line((11, 6, 174, 6), fill=(220, 242, 224, 30))
        veil_draw.point((8, 10), fill=(222, 245, 227, 92))
        veil_draw.point((178, 82), fill=(100, 167, 148, 92))
        canvas.alpha_composite(veil)

        # Minimal airborne animation keeps the cinematic backdrop alive.
        breeze = -1 if frame % 16 < 8 else 1
        for x, y, color in ((190, 28, "#eef5d7"), (202, 39, "#d6e7c5"), (221, 23, "#eff6da"),
                            (235, 47, "#bbd9b7"), (286, 35, "#e4efcf")):
            draw.point((x + breeze, y), fill=color)
            if (x + frame) % 3 == 0:
                draw.point((x + breeze + 1, y), fill=color)
        bird_x = 150 + frame // 6
        bird_y = 13 + (1 if frame % 12 in (0, 1, 10, 11) else 0)
        draw.line((bird_x, bird_y, bird_x + 2, bird_y + 1), fill="#6d6879")
        draw.line((bird_x + 2, bird_y + 1, bird_x + 4, bird_y - 1), fill="#6d6879")
        return

    draw.rectangle((0, 0, 319, 99), fill=COLORS["sky"])
    # Thin pixel-cloud bands like the reference loop.
    cloud_shift = (frame // 8) % 2
    draw.polygon([(174 + cloud_shift, 0), (319, 0), (319, 14), (298, 13), (284, 17), (227, 15), (213, 11), (181, 10)], fill=COLORS["cloud"])
    draw.polygon([(186 + cloud_shift, 7), (242, 7), (251, 12), (300, 12), (319, 17), (319, 20), (256, 18), (221, 15), (185, 14)], fill=COLORS["cloud_shadow"])
    draw.polygon([(29, 1), (105, 1), (112, 8), (143, 9), (163, 17), (151, 24), (103, 22), (86, 16), (45, 15)], fill=COLORS["sky_light"])
    # Sparse block dithering gives the sky the same handcrafted pixel texture.
    for x, y in ((31, 7), (34, 7), (37, 7), (101, 5), (104, 5), (107, 5), (111, 6), (116, 8),
                 (78, 20), (82, 21), (124, 16), (128, 16), (244, 8), (248, 9), (252, 9)):
        draw.point((x, y), fill="#6fb0a6")
    # Far mountain range.
    draw.polygon([(0, 39), (18, 21), (30, 25), (42, 17), (56, 30), (70, 22), (91, 42), (113, 34), (131, 45), (152, 38), (171, 52), (0, 56)], fill=COLORS["mountain_far"])
    draw.polygon([(0, 36), (18, 19), (31, 27), (43, 18), (58, 34), (69, 24), (91, 43), (83, 45), (69, 34), (56, 40), (41, 27), (31, 34), (18, 27), (8, 41)], fill=COLORS["snow"])
    draw.polygon([(0, 45), (18, 31), (30, 38), (43, 29), (57, 46), (70, 35), (93, 50), (117, 37), (143, 55), (0, 62)], fill=COLORS["mountain"])
    draw.polygon([(83, 55), (105, 34), (121, 43), (139, 37), (160, 56), (178, 42), (198, 59), (83, 63)], fill=COLORS["mountain_dark"])
    # Crag shadows and snow cuts make the left peak read as a real pixel mountain.
    draw.polygon([(5, 38), (18, 26), (22, 29), (13, 37), (24, 34), (34, 28), (29, 38), (17, 45)], fill=COLORS["mountain_dark"])
    draw.polygon([(20, 41), (34, 33), (43, 28), (39, 39), (49, 35), (44, 45), (34, 49)], fill=COLORS["mountain_deep"])
    draw.polygon([(31, 29), (43, 19), (48, 24), (42, 25), (39, 31)], fill="#c0c9c0")
    draw.polygon([(55, 43), (69, 27), (77, 34), (70, 34), (66, 42), (62, 39)], fill=COLORS["mountain_dark"])
    draw.line((11, 43, 25, 36), fill="#66807b", width=2)
    draw.line((28, 48, 42, 39), fill="#66807b", width=2)
    # Right range behind the hooded avatar.
    draw.polygon([(208, 58), (229, 43), (243, 48), (257, 37), (270, 44), (288, 32), (304, 40), (319, 34), (319, 64)], fill=COLORS["mountain_far"])
    draw.polygon([(224, 49), (230, 43), (237, 47), (243, 48), (257, 37), (264, 45), (271, 45), (288, 32), (296, 40), (304, 40), (319, 34), (319, 44), (303, 46), (289, 40), (275, 52), (261, 46), (246, 56)], fill=COLORS["snow"])
    draw.polygon([(211, 59), (230, 48), (242, 57), (258, 44), (272, 55), (289, 40), (303, 50), (319, 44), (319, 65)], fill=COLORS["mountain"])
    draw.polygon([(246, 56), (257, 43), (263, 47), (257, 50), (253, 57)], fill=COLORS["mountain_dark"])
    draw.polygon([(282, 48), (289, 39), (295, 44), (290, 45), (287, 51)], fill=COLORS["mountain_deep"])

    # Pine silhouettes stitch the mountain and meadow layers together.
    for x, height in ((7, 8), (18, 6), (24, 10), (74, 7), (82, 11), (144, 8), (151, 6),
                      (204, 9), (214, 7), (233, 10), (304, 8), (313, 11)):
        draw.rectangle((x, 56 - height // 2, x + 1, 60), fill="#3f5e45")
        draw.polygon([(x - 3, 57), (x, 49 + (10 - height)), (x + 4, 57)], fill="#4b683f")

    # Meadow and small depth clusters.
    draw.rectangle((0, 57, 319, 99), fill=COLORS["field_far"])
    draw.polygon([(0, 63), (37, 59), (71, 64), (107, 58), (145, 64), (185, 59), (221, 66), (262, 58), (319, 63), (319, 99), (0, 99)], fill=COLORS["field"])
    draw.polygon([(0, 69), (48, 65), (90, 70), (131, 64), (173, 70), (215, 65), (266, 70), (319, 64), (319, 99), (0, 99)], fill=COLORS["field_light"])
    draw.rectangle((0, 58, 319, 60), fill=COLORS["field_far"])
    # Mid-ground scenery: two rocks and a tiny weathered trail shelter.
    draw_boulder(draw, 86, 55, 14, 14)
    draw_boulder(draw, 184, 58, 13, 9, purple=True)
    draw.rectangle((106, 53, 119, 59), fill=COLORS["wood"])
    draw.rectangle((108, 58, 110, 68), fill="#51412f")
    draw.rectangle((116, 58, 118, 68), fill="#51412f")
    draw.rectangle((104, 50, 121, 53), fill="#4b5b4c")
    draw.rectangle((106, 48, 119, 50), fill="#648d85")
    draw.rectangle((108, 47, 119, 48), fill="#75aaa0")
    draw.line((111, 43, 111, 51), fill=COLORS["wood_light"], width=1)
    draw.point((115, 49), fill="#94c1b8")
    draw.line((104, 59, 121, 59), fill="#463828")

    # Meadow texture is built from tiny flower, grass, and stone pixels.
    for x, y, color in ((17, 72, "#536f39"), (24, 67, "#a4a95c"), (40, 74, "#555c79"),
                        (64, 69, "#718849"), (79, 75, "#a29b63"), (127, 70, "#b0ad72"),
                        (143, 65, "#7b8c61"), (153, 74, "#687fa0"), (168, 69, "#a78d3e"),
                        (201, 73, "#62759b"), (217, 67, "#788950"), (238, 72, "#506c3c"),
                        (293, 68, "#9ba350"), (309, 73, "#607d46")):
        draw.rectangle((x, y, x + 2, y + 1), fill=color)
    for x in (4, 31, 67, 82, 133, 176, 211, 226, 303):
        draw.line((x, 74, x + (1 if x % 2 else -1), 68), fill="#607b37")

    # Birds and tiny airborne pixels move through the loop.
    bird_y = 11 + (1 if frame % 12 in (0, 1, 10, 11) else 0)
    bird_x = 155 + frame // 6
    draw.line((bird_x, bird_y, bird_x + 2, bird_y + 1), fill=COLORS["bird"])
    draw.line((bird_x + 2, bird_y + 1, bird_x + 4, bird_y - 1), fill=COLORS["bird"])
    bird2_y = 32 + (frame % 8 == 0)
    draw.point((190, bird2_y), fill=COLORS["text"])
    draw.point((191, bird2_y + 1), fill=COLORS["text"])
    draw.point((192, bird2_y), fill=COLORS["text"])
    for x, y in ((113, 67), (137, 70), (153, 65), (203, 70), (222, 67), (70, 72)):
        draw.point((x, y), fill="#8c967b")


def draw_foreground(draw: ImageDraw.ImageDraw, frame: int) -> None:
    draw.rectangle((0, 94, 319, 99), fill=COLORS["grass_dark"])
    sway = -1 if frame % 16 < 8 else 1
    # Large overlapping leaf silhouettes create the dense near-camera depth of the reference.
    for x, direction, height in ((5, 1, 14), (18, -1, 10), (45, 1, 15), (58, -1, 13),
                                 (91, 1, 11), (124, -1, 12), (146, 1, 10), (177, -1, 15),
                                 (206, 1, 13), (236, -1, 11), (280, 1, 15), (309, -1, 14)):
        tip_x = x + direction * (5 + sway)
        draw.polygon([(x - 2, 99), (x, 99 - height), (tip_x, 99 - height - 4), (x + 2, 99 - height + 1), (x + 3, 99)], fill=COLORS["grass_dark"])
        draw.line((x + 1, 98, tip_x, 95 - height), fill="#2f6551")

    # Rounded leaf clumps and foreground stones prevent the baseline from looking repetitive.
    for x, y in ((34, 94), (99, 96), (139, 94), (199, 96), (234, 94), (289, 96)):
        draw.ellipse((x - 6, y - 5, x + 5, y + 4), fill=COLORS["grass_dark"])
        draw.ellipse((x - 3, y - 6, x + 3, y), fill=COLORS["leaf"])
        draw.point((x - 2, y - 3), fill="#4d784d")
    draw_boulder(draw, 113, 91, 12, 8)
    draw_boulder(draw, 215, 93, 10, 6, purple=True)

    # Fine grass blades fill the spaces between the larger shapes.
    for x in range(1, 320, 5):
        height = 4 + ((x * 11) % 12)
        color = COLORS["grass"] if x % 4 else COLORS["leaf"]
        draw.line((x, 99, x + sway, 99 - height), fill=color, width=1)
        if x % 3 == 0:
            draw.line((x + 2, 99, x + 5, 93 - (height // 3)), fill=COLORS["grass_dark"], width=1)

    flowers = (
        (7, 87, "flower_purple", True), (26, 90, "flower_purple", False),
        (62, 88, "flower_white", True), (88, 92, "flower_white", False),
        (108, 83, "flower_white", True), (132, 91, "flower_yellow", False),
        (160, 87, "flower_white", True), (191, 90, "flower_white", True),
        (225, 85, "flower_yellow", True), (255, 87, "flower_purple", True),
        (272, 91, "flower_purple", False), (299, 83, "flower_yellow", True),
        (315, 89, "flower_yellow", False),
    )
    for x, y, color_name, large in flowers:
        draw_field_flower(draw, x + sway, y, COLORS[color_name], sway, large=large)

    # A few high-contrast pixels read as dew and small petals during the loop.
    for x, y in ((15, 94), (52, 91), (75, 96), (102, 89), (150, 94), (183, 92),
                 (244, 96), (263, 92), (304, 94)):
        draw.point((x, y), fill="#83a98a")


def draw_polished_ambient(draw: ImageDraw.ImageDraw, frame: int) -> None:
    """Animate only a few foreground accents without covering the painted scenery."""
    sway = -1 if frame % 16 < 8 else 1
    for x, base_y, height in ((13, 99, 10), (44, 99, 7), (84, 99, 12), (131, 99, 8),
                              (188, 99, 10), (229, 99, 7), (296, 99, 12), (314, 99, 9)):
        draw.line((x, base_y, x + sway, base_y - height), fill="#183f38")
        draw.point((x + sway, base_y - height), fill="#356653")

    # Flower highlights pulse gently rather than moving the entire background.
    glow = "#fff0bc" if frame % 12 < 6 else "#e3d69f"
    for x, y in ((53, 88), (103, 87), (176, 89), (229, 86), (292, 88)):
        draw.point((x + sway, y), fill=glow)
    lavender = "#b9a3e5" if frame % 10 < 5 else "#907cc4"
    for x, y in ((18, 86), (276, 82), (307, 86)):
        draw.point((x - sway, y), fill=lavender)

    # Two tiny drifting petals add motion visible even when the avatar is idle.
    petal_phase = frame % 12
    draw.point((204 + petal_phase // 4, 70 + petal_phase // 6), fill="#f2efd4")
    draw.point((240 - petal_phase // 5, 63 + petal_phase // 4), fill="#d6c8ed")


def draw_hooded_avatar(draw: ImageDraw.ImageDraw, frame: int) -> None:
    x = 267
    bob = 1 if frame in (8, 9, 10, 20, 21) else 0
    walking = 8 <= frame <= 12
    # Hood and the faceless interior are derived from tallamSai's GitHub avatar.
    draw.polygon([(x - 8, 20 + bob), (x - 3, 17 + bob), (x + 5, 18 + bob), (x + 10, 23 + bob), (x + 12, 33 + bob), (x + 8, 43 + bob), (x - 9, 43 + bob), (x - 12, 33 + bob)], fill=COLORS["hood"])
    draw.polygon([(x - 7, 22 + bob), (x - 2, 19 + bob), (x + 5, 20 + bob), (x + 8, 25 + bob), (x + 6, 29 + bob), (x + 2, 25 + bob), (x - 5, 25 + bob), (x - 8, 31 + bob), (x - 10, 29 + bob)], fill=COLORS["hood_light"])
    draw.line((x - 6, 22 + bob, x + 4, 20 + bob), fill="#535a76")
    draw.polygon([(x - 6, 26 + bob), (x + 5, 26 + bob), (x + 8, 32 + bob), (x + 5, 40 + bob), (x - 5, 40 + bob), (x - 8, 33 + bob)], fill=COLORS["void"])
    # Subtle animated glints make the otherwise faceless portrait feel alive.
    if frame not in (6, 7, 18):
        draw.point((x - 2, 32 + bob), fill=COLORS["glint"])
        draw.point((x + 3, 32 + bob), fill=COLORS["glint"])
    draw.point((x + 7, 23 + bob), fill="#55545b")
    draw.point((x - 7, 24 + bob), fill="#55545b")

    # Cloak torso and mantle.
    draw.polygon([(x - 10, 42 + bob), (x - 5, 38 + bob), (x + 6, 38 + bob), (x + 11, 43 + bob), (x + 9, 68 + bob), (x - 9, 68 + bob)], fill=COLORS["cloak"])
    draw.polygon([(x - 9, 42 + bob), (x - 3, 39 + bob), (x + 5, 40 + bob), (x + 9, 44 + bob), (x + 4, 48 + bob), (x - 4, 46 + bob)], fill=COLORS["hood_light"])
    draw.polygon([(x - 3, 40 + bob), (x + 4, 40 + bob), (x + 2, 47 + bob), (x - 1, 47 + bob)], fill="#278d7b")
    draw.point((x + 1, 42 + bob), fill="#83e1ca")
    draw.polygon([(x - 7, 48 + bob), (x - 2, 45 + bob), (x + 7, 52 + bob), (x + 7, 65 + bob), (x - 6, 65 + bob)], fill=COLORS["cloak_light"])
    draw.line((x - 4, 49 + bob, x + 5, 55 + bob), fill="#45454d")
    draw.line((x - 5, 58 + bob, x + 5, 61 + bob), fill="#24262c")
    draw.point((x, 48 + bob), fill="#e0bb64")
    draw.point((x, 49 + bob), fill="#7bd9c2")
    draw.line((x - 5, 63 + bob, x + 6, 63 + bob), fill="#58405e")
    # Sparse constellation pixels echo the starry texture in the GitHub avatar.
    for sx, sy, color in ((-5, 52, "#7686c6"), (4, 55, "#b58fc9"), (-2, 58, "#6fb9bd"),
                          (5, 61, "#d6b55d"), (-4, 64, "#8f76b5")):
        draw.point((x + sx, sy + bob), fill=color)

    arm_swing = 2 if walking else (1 if frame % 12 < 6 else 0)
    draw.polygon([(x - 10, 43 + bob), (x - 13, 47 + bob), (x - 13 - arm_swing, 61 + bob), (x - 9 - arm_swing, 62 + bob), (x - 6, 49 + bob)], fill=COLORS["cloak"])
    draw.polygon([(x + 9, 43 + bob), (x + 13, 47 + bob), (x + 13 + arm_swing, 60 + bob), (x + 9 + arm_swing, 61 + bob), (x + 6, 49 + bob)], fill=COLORS["cloak"])
    draw.point((x - 13 - arm_swing, 62 + bob), fill=COLORS["hood_light"])
    draw.point((x + 13 + arm_swing, 61 + bob), fill=COLORS["hood_light"])

    left_step = -2 if walking and frame % 2 == 0 else 0
    right_step = 2 if walking and frame % 2 == 1 else 0
    draw.polygon([(x - 8, 66 + bob), (x - 1, 66 + bob), (x - 2 + left_step, 84), (x - 9 + left_step, 84)], fill=COLORS["cloak"])
    draw.polygon([(x, 66 + bob), (x + 8, 66 + bob), (x + 9 + right_step, 84), (x + 1 + right_step, 84)], fill=COLORS["cloak_edge"])
    draw.rectangle((x - 9 + left_step, 83, x - 1 + left_step, 85), fill="#29202a")
    draw.rectangle((x + 1 + right_step, 83, x + 10 + right_step, 85), fill="#29202a")
    draw.line((x - 8 + left_step, 85, x - 1 + left_step, 85), fill="#6f4d3e")
    draw.line((x + 2 + right_step, 85, x + 10 + right_step, 85), fill="#6f4d3e")


def draw_stats(draw: ImageDraw.ImageDraw, stats: dict[str, int | str]) -> None:
    pixel_text(draw, (12, 9), f"@{stats['username']}", COLORS["text"], shadow=COLORS["text_shadow"])
    # Small original terminal/profile glyph before the handle.
    draw.rectangle((7, 10, 9, 15), outline=COLORS["text"])
    draw.point((6, 11), fill=COLORS["text"])
    draw.line((8, 12, 9, 12), fill=COLORS["text"])

    pixel_text(draw, (12, 29), "COMMITS", COLORS["accent"], shadow=COLORS["accent_shadow"])
    pixel_text(draw, (12, 37), "(LAST YEAR)", COLORS["text"], shadow=COLORS["text_shadow"])
    pixel_text(draw, (12, 46), str(stats["commits_last_year"]), COLORS["text"], shadow=COLORS["text_shadow"])

    pixel_text(draw, (101, 29), "PULL REQUESTS", COLORS["accent"], shadow=COLORS["accent_shadow"])
    pixel_text(draw, (101, 38), str(stats["pull_requests"]), COLORS["text"], shadow=COLORS["text_shadow"])
    pixel_text(draw, (101, 50), "STARS", COLORS["accent"], shadow=COLORS["accent_shadow"])
    pixel_text(draw, (101, 59), str(stats["stars"]), COLORS["text"], shadow=COLORS["text_shadow"])

    pixel_text(draw, (12, 55), "STREAK", COLORS["accent"], shadow=COLORS["accent_shadow"])
    streak = int(stats["streak"])
    pixel_text(draw, (12, 64), f"{streak} DAY" + ("" if streak == 1 else "S"), COLORS["text"], shadow=COLORS["text_shadow"])
    pixel_text(draw, (12, 77), "RANK:", COLORS["accent"], shadow=COLORS["accent_shadow"])
    pixel_text(draw, (46, 77), str(stats["rank"]), COLORS["text"], shadow=COLORS["text_shadow"])


def render_frame(stats: dict[str, int | str], frame_number: int) -> Image.Image:
    scene = Image.new("RGBA", LOGICAL_SIZE, (0, 0, 0, 0))
    draw = ImageDraw.Draw(scene)
    draw_background(scene, draw, frame_number)
    draw_hooded_avatar(draw, frame_number)
    if SCENERY_PATH.exists():
        draw_polished_ambient(draw, frame_number)
    else:
        draw_foreground(draw, frame_number)
    draw_stats(draw, stats)

    # Transparent rounded corners match the recorded card on any GitHub theme.
    mask = Image.new("L", LOGICAL_SIZE, 0)
    ImageDraw.Draw(mask).rounded_rectangle((1, 1, 318, 98), radius=6, fill=255)
    scene.putalpha(mask)
    return scene.resize(OUTPUT_SIZE, Image.Resampling.NEAREST)


def render(stats: dict[str, int | str]) -> None:
    ASSETS.mkdir(parents=True, exist_ok=True)
    frames = [render_frame(stats, index) for index in range(FRAME_COUNT)]
    frames[0].save(PREVIEW_PATH)
    frames[0].save(
        GIF_PATH,
        save_all=True,
        append_images=frames[1:],
        duration=FRAME_DURATION_MS,
        loop=0,
        disposal=2,
        optimize=True,
    )
    print(f"Generated {GIF_PATH} ({FRAME_COUNT} frames, {FRAME_DURATION_MS}ms each)")


if __name__ == "__main__":
    render(load_stats())
