"""Write the model's author, license and source URL into a standalone GLB."""
import argparse
import json
from pathlib import Path
import struct


def stamp(model, model_id):
    original = model.read_bytes()
    magic, version, total, size, kind = struct.unpack_from('<4sIII4s', original)
    if (magic, version, total, kind) != (b'glTF', 2, len(original), b'JSON'):
        raise ValueError(f'Expected a glTF 2.0 binary: {model}')
    document = json.loads(original[20:20 + size])
    asset = document['asset']
    slug = model_id or model.parent.name
    source = f'https://github.com/StevenYutianXia/timeber-models/tree/main/models/{slug}'
    credit = ('Original model © 2026 夏誉天 (StevenYutianXia), CC BY-SA 4.0 '
              '(https://creativecommons.org/licenses/by-sa/4.0/). '
              f'See {source} for sources, changes and third-party credits.')
    previous = asset.get('copyright', '')
    if credit in previous:
        return
    asset['copyright'] = (previous + ' ' + credit).strip()
    # Keep mesh data, material data and all subsequent binary chunks intact.
    info = json.dumps(document, separators=(',', ':'), ensure_ascii=False).encode('utf-8')
    info += b' ' * (-len(info) % 4)
    content = original[20 + size:]
    header = struct.pack('<4sIII4s', magic, version, 20 + len(info) + len(content), len(info), kind)
    temporary = model.with_suffix('.glb.tmp')
    temporary.write_bytes(header + info + content)
    temporary.replace(model)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('models', type=Path, nargs='+', metavar='MODEL.glb')
    parser.add_argument('--model-id', help='Model directory name, for files exported into another directory.')
    args = parser.parse_args()
    for item in args.models:
        stamp(item, args.model_id)
