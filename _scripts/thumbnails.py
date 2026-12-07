import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MEDIA = ROOT / 'media'
THUMBS = ROOT / 'thumbs'
VIDEO_EXTENSIONS = {'.mov', '.mp4', '.webm'}
SCALE = 'scale=320:320:force_original_aspect_ratio=increase'


def build_command(source, target):
    is_video = source.suffix.lower() in VIDEO_EXTENSIONS
    video_filter = f'thumbnail,{SCALE}' if is_video else SCALE
    return [
        'ffmpeg', '-loglevel', 'error', '-y',
        '-i', str(source),
        '-vf', video_filter,
        '-frames:v', '1',
        '-q:v', '70',
        str(target),
    ]


def main():
    THUMBS.mkdir(exist_ok=True)
    sources = sorted(path for path in MEDIA.iterdir() if path.is_file())
    pending = [(source, THUMBS / f'{source.stem}.webp') for source in sources]
    pending = [(source, target) for source, target in pending if not target.exists()]

    with ThreadPoolExecutor() as executor:
        commands = [build_command(source, target) for source, target in pending]
        list(executor.map(lambda command: subprocess.run(command, check=True), commands))

    print(f'{len(pending)} thumbnails created, {len(sources) - len(pending)} already existed')


if __name__ == '__main__':
    sys.exit(main())
