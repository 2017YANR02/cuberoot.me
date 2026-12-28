"""Extract the transitive Lean sources needed by the paper from a local openai/math snapshot."""
import pathlib, re, sys, shutil
root = pathlib.Path(sys.argv[1]).resolve() / 'lean'
target = pathlib.Path(__file__).resolve().parent
seen = set()
def visit(m):
    if m in seen or not m.startswith('OAI.'):
        return
    p = pathlib.Path(m.replace('.','/')+'.lean')
    s = (root/p).read_text()
    seen.add(m)
    (target/p).parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(root/p,target/p)
    for x in re.findall(r'^(?:(?:public|private|meta|all) )*import (?:all )?([\w.]+)',s,re.M):
        visit(x)
visit('OAI.NumberTheory.Transcendence.Schanuel.Discrepancy')
print('Staged',len(seen),'Lean source modules')
