r"""
Builds all presskit media assets, WebP thumbnails, 720p web gameplay preview &
music-free raw B-roll, and downloadable ZIP packs for Furtified! into
D:\Projects\ikesys\presskit\furtified\.
"""
import subprocess
import zipfile
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

GAME = Path(r"d:\Projects\money\furtified")
PK = Path(r"D:\Projects\ikesys\presskit\furtified")

D_LOGOS = PK / "media" / "logos"
D_KEYART = PK / "media" / "keyart"
D_PORTRAITS = PK / "media" / "portraits"
D_SHOTS = PK / "media" / "screenshots"
D_VIDEO = PK / "media" / "video"
D_THUMBS = PK / "media" / "thumbs"
D_DL = PK / "downloads"

for d in (D_LOGOS, D_KEYART, D_PORTRAITS, D_SHOTS, D_VIDEO, D_THUMBS, D_DL):
    d.mkdir(parents=True, exist_ok=True)

logo_src = Image.open(GAME / "public" / "furtified_logo.webp").convert("RGBA")
icon_src = Image.open(GAME / "ios-assets" / "AppIcon-1024.png").convert("RGB")
header_src = Image.open(GAME / "ios-assets" / "marketing" / "header-5244x2950.png").convert("RGB")
clean_src = Image.open(GAME / "ios-assets" / "marketing" / "key_art_master.jpg").convert("RGB")


def save_webp_thumb(img: Image.Image, out_name: str, max_w: int = 720, quality: int = 84) -> None:
    im = img.copy()
    if im.width > max_w:
        nh = int(round(im.height * (max_w / im.width)))
        im = im.resize((max_w, nh), Image.Resampling.LANCZOS)
    im.save(D_THUMBS / out_name, "WEBP", quality=quality, method=6)


# 1) Logos & App Icons
logo_canvas = Image.new("RGBA", (1280, 720), (0, 0, 0, 0))
scale = min(1140 / logo_src.width, 600 / logo_src.height)
lw, lh = int(round(logo_src.width * scale)), int(round(logo_src.height * scale))
logo_fit = logo_src.resize((lw, lh), Image.Resampling.LANCZOS)
logo_canvas.paste(logo_fit, ((1280 - lw) // 2, (720 - lh) // 2), logo_fit)
logo_canvas.save(D_LOGOS / "library_logo_1280x720.png", "PNG", optimize=True)
save_webp_thumb(logo_canvas, "logos__library_logo_1280x720.webp", 720)

for sz, fname in [
    (1024, "icon_app_1024x1024.png"),
    (512, "icon_shortcut_512x512.png"),
    (256, "icon_shortcut_256x256.png"),
    (184, "icon_community_184x184.png"),
]:
    ic = icon_src.resize((sz, sz), Image.Resampling.LANCZOS)
    ic.save(D_LOGOS / fname, "PNG", optimize=True)
save_webp_thumb(icon_src, "logos__icon_app_1024x1024.webp", 512)
print("[OK] Logos & icons")


# 2) Key Art & Store Covers
def crop_fill(src: Image.Image, w: int, h: int, x_bias: float = 0.50, y_bias: float = 0.50) -> Image.Image:
    sc = max(w / src.width, h / src.height)
    nw, nh = int(round(src.width * sc)), int(round(src.height * sc))
    r = src.resize((nw, nh), Image.Resampling.LANCZOS)
    lx = int(round((nw - w) * x_bias))
    ty = int(round((nh - h) * y_bias))
    return r.crop((lx, ty, lx + w, ty + h))


def compose_vertical_cover(
    w: int,
    h: int,
    logo_box: tuple[float, float, float],
    x_bias: float = 0.45,
    sky_pad_frac: float = 0.24,
) -> Image.Image:
    # Extend the sunlit blue sky smoothly upward so the logo floats cleanly above Smoky on the Keep
    pad_top = int(round(h * sky_pad_frac))
    art_h = h - pad_top
    art = crop_fill(clean_src, w, art_h, x_bias=x_bias, y_bias=0.55)

    # Build smooth sky gradient (heavily blurred horizontally so cloud edges never streak vertically)
    top_strip = art.crop((0, 0, w, 24)).filter(ImageFilter.GaussianBlur(radius=48))
    top_row = top_strip.crop((0, 6, w, 7)).resize((w, pad_top + 110), Image.Resampling.BILINEAR)
    sky_top = Image.new("RGB", (w, pad_top + 110), (74, 158, 222))
    bg = Image.new("RGB", (w, h), (74, 158, 222))
    sky_grad = Image.new("RGB", (w, pad_top + 110))
    for y in range(pad_top + 110):
        t = (1.0 - y / (pad_top + 110)) ** 1.25
        row_a = top_row.crop((0, y, w, y + 1))
        row_b = sky_top.crop((0, y, w, y + 1))
        sky_grad.paste(Image.blend(row_a, row_b, t * 0.72), (0, y))
    bg.paste(sky_grad, (0, 0))

    # Feather art onto bg across a smooth blend zone
    art_rgba = art.convert("RGBA")
    alpha = Image.new("L", (w, art_h), 255)
    dr_a = ImageDraw.Draw(alpha)
    feather = min(110, art_h // 6)
    for y in range(feather):
        a = int(255 * (y / feather))
        dr_a.line([(0, y), (w, y)], fill=a)
    art_rgba.putalpha(alpha)

    canvas = bg.convert("RGBA")
    canvas.paste(art_rgba, (0, pad_top), art_rgba)

    fx, fy, frac_w = logo_box
    tw = int(round(w * frac_w))
    th = int(round(logo_src.height * (tw / logo_src.width)))
    ls = logo_src.resize((tw, th), Image.Resampling.LANCZOS)
    px = int(round(w * fx - tw / 2))
    py = int(round(h * fy - th / 2))

    sh = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    sh_fill = Image.new("RGBA", ls.size, (16, 28, 42, 160))
    sh_fill.putalpha(ls.getchannel("A"))
    sh.paste(sh_fill, (px + 4, py + 10), sh_fill)
    sh = sh.filter(ImageFilter.GaussianBlur(radius=12))
    canvas = Image.alpha_composite(canvas, sh)
    canvas.paste(ls, (px, py), ls)
    return canvas.convert("RGB")


# Landscape Cover (supersampled directly from 5244x2950 master header!)
cov_land = header_src.resize((1920, 1080), Image.Resampling.LANCZOS)
cov_land.save(D_KEYART / "cover_landscape_1920x1080.jpg", "JPEG", quality=92, optimize=True)
save_webp_thumb(cov_land, "keyart__cover_landscape_1920x1080.webp", 960)

# Clean Landscape Key Art (No Text / Logo)
cov_clean = clean_src.resize((1920, 1080), Image.Resampling.LANCZOS)
cov_clean.save(D_KEYART / "keyart_clean_landscape_1920x1080.jpg", "JPEG", quality=92, optimize=True)
save_webp_thumb(cov_clean, "keyart__keyart_clean_landscape_1920x1080.webp", 960)
save_webp_thumb(cov_clean, "hero_bg.webp", 1440, quality=80)

# Portrait & Square Store Covers (logo cleanly in sunlit sky above Smoky & the Cat Keep)
cov_port = compose_vertical_cover(1080, 1920, (0.50, 0.145, 0.80), x_bias=0.45, sky_pad_frac=0.25)
cov_port.save(D_KEYART / "cover_portrait_1080x1920.jpg", "JPEG", quality=92, optimize=True)
save_webp_thumb(cov_port, "keyart__cover_portrait_1080x1920.webp", 640)

cov_sq = compose_vertical_cover(800, 800, (0.50, 0.165, 0.64), x_bias=0.46, sky_pad_frac=0.24)
cov_sq.save(D_KEYART / "cover_square_800x800.jpg", "JPEG", quality=92, optimize=True)
save_webp_thumb(cov_sq, "keyart__cover_square_800x800.webp", 640)
print("[OK] Key art & covers")


# 3) 6 Illustrated Character Portraits (3 Keep Commanders + 3 Canine Bosses)
PORTRAIT_SPECS = [
    ("cmd_smoky.webp", "commander_01_smoky.png"),
    ("cmd_frostwhisker.webp", "commander_02_frostwhisker.png"),
    ("cmd_boomer.webp", "commander_03_capt_boomer.png"),
    ("boss_barkus.webp", "boss_01_chieftain_barkus.png"),
    ("boss_poodle.webp", "boss_02_baron_von_poodle.png"),
    ("boss_rex.webp", "boss_03_dreadhound_rex.png"),
]
for src_name, out_name in PORTRAIT_SPECS:
    im = Image.open(GAME / "public" / "portraits" / src_name).convert("RGB")
    up = im.resize((512, 512), Image.Resampling.LANCZOS).filter(
        ImageFilter.UnsharpMask(radius=1.1, percent=95, threshold=3)
    )
    up.save(D_PORTRAITS / out_name, "PNG", optimize=True)
    save_webp_thumb(up, f"portraits__{out_name.replace('.png', '.webp')}", 380)
print("[OK] 6 character portraits")


# 4) 5 Clean HD Portrait Screenshots (1200x1600 JPG directly from 2048x2732 raw 3:4 captures)
RAW_SHOTS = GAME / "ios-assets" / "screenshots" / "raw"
SHOT_SPECS = [
    ("ipad_01_hub.png", "screenshot_01_frostpeak_keep_hub_1200x1600.jpg"),
    ("ipad_03_combat.png", "screenshot_02_meadowlands_yarn_barrage_1200x1600.jpg"),
    ("ipad_05_relic.png", "screenshot_03_roguelite_relic_draft_1200x1600.jpg"),
    ("ipad_02_squad.png", "screenshot_04_pawtector_cat_squad_1200x1600.jpg"),
    ("ipad_04_desert.png", "screenshot_05_sunbeam_dunes_siege_1200x1600.jpg"),
]
for raw_name, out_name in SHOT_SPECS:
    im = Image.open(RAW_SHOTS / raw_name).convert("RGB")
    resized = im.resize((1200, 1600), Image.Resampling.LANCZOS)
    resized.save(D_SHOTS / out_name, "JPEG", quality=92, optimize=True)
    save_webp_thumb(resized, f"screenshots__{out_name.replace('.jpg', '.webp')}", 600)
print("[OK] 5 HD portrait screenshots")


# 5) Web Gameplay Preview MP4 (with music/SFX) & Music-Free Raw B-Roll (720p)
PREV_SRC = GAME / "ios-assets" / "previews" / "furtified-preview-ipad-1200x1600.mp4"
TRAILER_OUT = D_VIDEO / "furtified_preview_720p.mp4"
BROLL_OUT = D_VIDEO / "furtified_broll_nomusic_720p.mp4"

if not TRAILER_OUT.exists():
    subprocess.run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(PREV_SRC),
        "-vf", "scale=720:-2,format=yuv420p",
        "-c:v", "libx264", "-crf", "24", "-preset", "medium",
        "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart",
        str(TRAILER_OUT),
    ], check=True)

if not BROLL_OUT.exists():
    subprocess.run([
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
        "-i", str(PREV_SRC),
        "-an",
        "-vf", "scale=720:-2,format=yuv420p",
        "-c:v", "libx264", "-crf", "24", "-preset", "medium",
        "-movflags", "+faststart",
        str(BROLL_OUT),
    ], check=True)
print(
    f"[OK] 720p preview ({TRAILER_OUT.stat().st_size / 1048576:.2f} MB) & "
    f"music-free B-roll ({BROLL_OUT.stat().st_size / 1048576:.2f} MB)"
)


# 6) Build 4 Downloadable ZIP Bundles
def make_zip(zip_path: Path, files: list[tuple[Path, str]]) -> None:
    with zipfile.ZipFile(zip_path, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=6) as zf:
        for src_p, arcname in files:
            zf.write(src_p, arcname)
    mb = zip_path.stat().st_size / (1024 * 1024)
    print(f"  [ZIP] {zip_path.name} ({mb:.2f} MB)")


logo_keyart_portraits = (
    [(p, f"logos/{p.name}") for p in sorted(D_LOGOS.glob("*.png"))]
    + [(p, f"keyart/{p.name}") for p in sorted(D_KEYART.glob("*.jpg"))]
    + [(p, f"portraits/{p.name}") for p in sorted(D_PORTRAITS.glob("*.png"))]
)
shots_list = [(p, f"screenshots/{p.name}") for p in sorted(D_SHOTS.glob("*.jpg"))]

make_zip(D_DL / "Furtified_Logos_KeyArt_Portraits.zip", logo_keyart_portraits)
make_zip(D_DL / "Furtified_Screenshots_HD.zip", shots_list)
make_zip(D_DL / "Furtified_BRoll_NoMusic_720p.zip", [(BROLL_OUT, BROLL_OUT.name)])
make_zip(
    D_DL / "Furtified_PressKit_AllMedia.zip",
    logo_keyart_portraits + shots_list + [(TRAILER_OUT, f"video/{TRAILER_OUT.name}")],
)

print("\nFurtified press kit media build complete!")
