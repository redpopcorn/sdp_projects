"""Run from a scheduler after interactive moodle-dl setup. Keep secrets outside Git."""
from pathlib import Path
import subprocess, sys, json
from private import build

folder=Path(sys.argv[1]).resolve()
if folder.is_relative_to(Path(__file__).resolve().parents[1]):
    raise SystemExit('Use a separate private folder outside the repository.')
cfg=json.loads((folder/'config.json').read_text('utf8'))
if cfg.get('use_http') or cfg.get('moodle_domain','').startswith('http:'):
    raise SystemExit('Configure a verified HTTPS Moodle endpoint first.')
subprocess.run([sys.argv[2] if len(sys.argv)>2 else 'moodle-dl'],cwd=folder,check=True)
build(folder)
