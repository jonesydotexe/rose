"""Build one offline file from a trusted ROSE-003 snapshot on stdin."""
import base64
import hashlib
import json
from pathlib import Path
import re
import sys

import registry

ROOT = Path(__file__).resolve().parents[1]


def build(doc):
    registry.validate(doc)
    scripts = []
    for name in ('analyser', 'teaching-classes', 'constraints', 'service'):
        code = (ROOT / 'core/lexical' / (name + '.mjs')).read_text()
        # Only the four known, single-line module headers are bundled.
        code = re.sub(r'^import .*;$', '', code, flags=re.M)
        scripts.append(re.sub(r'^export ', '', code, flags=re.M))
    scripts.insert(1, 'const nativeClassify = classify;')
    payload = json.dumps([doc, (ROOT/'tools/rose-002.csv').read_text()],
                         ensure_ascii=True, separators=(',', ':')).replace('<', r'\u003c')
    scripts += ["const [snapshot, csv] = JSON.parse(document.getElementById('data').textContent);",
                (ROOT/'workbench/app.js').read_text()]
    script = "(() => {\n'use strict';\n" + '\n'.join(scripts) + '\n})();'
    digest = base64.b64encode(hashlib.sha256(script.encode()).digest()).decode()
    page = (ROOT/'workbench/template.html').read_text()
    return page.replace('HASH', digest).replace('SCRIPT_BODY', script).replace('PRIVATE_DATA', payload)


if __name__ == '__main__':
    print(build(json.load(sys.stdin)))
