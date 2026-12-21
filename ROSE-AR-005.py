"""Refresh the embedded offline modules in place. Run from the repository root."""
from pathlib import Path
import json

def refreshed():
    page = Path("ROSE-AR-005.html").read_text()
    prefix, rest = page.split('<script type="application/json" id="sources">')
    _, suffix = rest.split('</script>', 1)
    modules = [Path(f"ROSE-AR-{name}.html").read_text()
               for name in ("Alphabet", "002", "003", "004")]
    data = json.dumps(modules, ensure_ascii=False).replace('<', r'\u003c')
    return prefix + '<script type="application/json" id="sources">' + data + '</script>' + suffix

if __name__ == "__main__":
    Path("ROSE-AR-005.html").write_text(refreshed())
