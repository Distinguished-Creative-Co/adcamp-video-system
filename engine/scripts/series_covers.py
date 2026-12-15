"""Package three finished portrait artworks and export the approved companion JPEG."""
import argparse
from pathlib import Path
import shutil
import subprocess
import tempfile

NAMES = dict(a="A-Signature.jpg", b="B-Concept.jpg", c="C-Curiosity.jpg")


def jpeg(inputs, filters, dest):
    cmd = ["ffmpeg", "-v", "error", "-nostdin", "-n"]
    for path in inputs:
        cmd.extend(["-i", str(path.resolve())])
    subprocess.run(cmd + ["-filter_complex", filters, "-frames:v", "1",
                          "-q:v", "1", str(dest)], check=True)
    if not dest.is_file() or not dest.stat().st_size:
        raise ValueError("Missing image output")


def package(folder, artwork):
    if folder.exists():
        raise FileExistsError(folder)
    if len({p.resolve() for p in artwork}) != 3 or not all(p.is_file() for p in artwork):
        raise ValueError("Provide three different local artwork files")
    with tempfile.TemporaryDirectory(dir=folder.parent) as temp:
        stage = Path(temp) / "covers"
        stage.mkdir()
        images = [stage / name for name in NAMES.values()]
        for source, dest in zip(artwork, images):
            jpeg([source], "scale=1080:1920:force_original_aspect_ratio=increase:"
                 "flags=lanczos,crop=1080:1920,setsar=1", dest)
        jpeg(images, "hstack=inputs=3,scale=810:480", stage / "Comparison.jpg")
        stage.rename(folder)


def pick(folder, letter, video):
    if video.suffix.lower() != ".mp4" or not video.is_file():
        raise ValueError("Supply the existing final MP4")
    target = video.with_name(video.stem + "-Cover.jpg")
    with (folder / NAMES[letter]).open("rb") as source, target.open("xb") as dest:
        shutil.copyfileobj(source, dest)
    print(target)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--art", nargs=3, type=Path, metavar=("A", "B", "C"))
    mode.add_argument("--pick", choices=NAMES)
    parser.add_argument("--video", type=Path)
    args = parser.parse_args()
    if args.art:
        package(args.folder, args.art)
    elif args.video:
        pick(args.folder, args.pick, args.video)
    else:
        parser.error("--pick requires --video")
