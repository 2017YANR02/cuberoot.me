"""Generate the site manuscript, PDF and source download from paper/main.tex."""
from html import unescape
import json
from pathlib import Path
import re
import shutil
import subprocess
import tempfile
from zipfile import ZipFile, ZIP_DEFLATED

root = Path(__file__).resolve().parent
repo = root.parents[1]
client = repo / 'core/packages/client'
slug = root.name
page = client / 'app/[lang]/math' / slug
public = client / 'public/papers' / slug
public.mkdir(parents=True, exist_ok=True)
scratch = repo / '.tmp/scratch'
scratch.mkdir(parents=True, exist_ok=True)
work = Path(tempfile.mkdtemp(prefix='exp-paper-', dir=scratch))
print(work, flush=True)
tex = root / 'paper/main.tex'
# The final numerator is fixed, but the common denominator still varies.
if r'-v_0,&\sigma(i)=0,' not in tex.read_text():
    raise ValueError('Compare the last row with heightMap_apply in Height.lean')
shutil.copy(tex, work)
subprocess.run(['tectonic', '--keep-logs', 'main.tex'], cwd=work, check=True)
if re.search(r'undefined references|undefined citations|Missing character|Overfull \\[hv]box',
             (work/'main.log').read_text(), re.I):
    raise ValueError('Check the PDF log in ' + str(work))
subprocess.run(['latexmlc', '--format=html5', '--pmml', '--nodefaultresources',
                '--log=conversion.log', '--dest=main.html', 'main.tex'], cwd=work, check=True)
doc = (work/'main.html').read_text()
article = doc.split('<article ', 1)[1].split('>', 1)[1].split('</article>', 1)[0]
if '<math' not in article or re.search(r'<script\b|<iframe\b|\son\w+=|javascript:|ltx_ERROR|ltx_missing|/Users/', article, re.I):
    raise ValueError('Review the generated paper markup')
def heading(match):
    attr, text = match.groups()
    tag = 'h3' if 'ltx_title_theorem' in attr else 'strong'
    return f'<{tag}{attr}>{text}</{tag}>'
article = re.sub(r'<h6([^>]*)>(.*?)</h6>', heading, article, flags=re.S)
article = re.sub(r'<h1[^>]*>(.*?)</h1>', r'<h2>\1</h2>', article, flags=re.S)
article = article.replace('<br class="ltx_break">', ' ')
sections = [{'id': id_, 'title': unescape(re.sub('<[^>]+>', '', title)).strip()}
            for id_, title in re.findall(r'<section id="([^"]+)"[^>]*>\s*<h2[^>]*>(.*?)</h2>', article, re.S)]
if not sections or 'id="S1.Thmtheorem2"' not in article or 'id="S4.Thmtheorem3"' not in article:
    raise ValueError('Check theorem anchors on the landing page')
(page/'manuscript.json').write_text(json.dumps({'sections': sections, 'html': article}, ensure_ascii=False, indent=2)+'\n')
for ext in ('pdf', 'html'):
    shutil.copyfile(work/f'main.{ext}', root/'paper'/('paper.pdf' if ext == 'pdf' else 'main.html'))
shutil.copyfile(work/'main.pdf', public/f'{slug}-v1.pdf')
files = [root/p for p in ['ExpRel.lean', 'OpenAIInput.lean', 'lean-toolchain', 'lakefile.lean',
                          'lake-manifest.json', 'OAI/LICENSE', 'verify.sh', 'README.md',
                          'paper/main.tex', 'prepare.py']]
for folder in ('ExpRel', 'OAI'):
    files += sorted((root/folder).rglob('*.lean'))
with ZipFile(public/f'{slug}-v1-source.zip', 'w', ZIP_DEFLATED) as bundle:
    for file in files:
        bundle.write(file, f'{slug}-v1/{file.relative_to(root)}')
