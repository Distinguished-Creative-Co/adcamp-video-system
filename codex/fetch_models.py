"""Fill the private cache from fixed revisions, verifying before any model loads."""
import hashlib
import os
from pathlib import Path
import subprocess
from huggingface_hub import hf_hub_download

root = Path(os.environ["HF_HOME"]).parent


def matches(path, digest):
    if not path.is_file():
        return False
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest() == digest


for line in Path(__file__).with_name("speech.sha256").read_text().splitlines():
    digest, rel = line.split()
    target = root / rel
    if rel.startswith("hf/"):
        _, _, repo, _, revision, filename = Path(rel).parts
        if not matches(target, digest):
            hf_hub_download(repo.removeprefix("models--").replace("--", "/"),
                            filename, revision=revision, force_download=True)
        if not matches(target, digest):
            raise SystemExit(f"Checksum mismatch for {rel}")
        # WhisperX resolves model names through the offline main ref.
        ref = target.parents[2] / "refs/main"
        ref.parent.mkdir(parents=True, exist_ok=True)
        ref.write_text(revision)
    elif not matches(target, digest):
        target.parent.mkdir(parents=True, exist_ok=True)
        partial = target.with_suffix(".partial")
        url = "https://download.pytorch.org/torchaudio/models/" + target.name
        subprocess.run(["curl", "-fsSL", "--retry", "3", "-o", partial, url], check=True)
        if not matches(partial, digest):
            partial.unlink()
            raise SystemExit(f"Checksum mismatch for {rel}")
        partial.replace(target)
