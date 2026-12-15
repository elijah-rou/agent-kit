"""Share one policy across Codex and Pi. Claude retains its legacy configuration."""
from pathlib import Path
import sys

source = Path("codex/AGENTS.md").read_bytes()
target = Path("pi/AGENTS.md")
if "--check" in sys.argv:
    if target.read_bytes() != source:
        sys.exit("Run python3 scripts/sync-codex.py to refresh Pi instructions")
else:
    target.write_bytes(source)
