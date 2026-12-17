"""Build an Xcode vector catalog from shared timer and homepage artwork."""
import json
import re
import sys
from pathlib import Path

source = Path(__file__).resolve().parents[3] / "packages/event-icon/svg"
catalog = Path(sys.argv[1])
catalog.mkdir(parents=True, exist_ok=True)
info = {"version": 1, "author": "xcode"}

def write_if_changed(path, text):
    # Preserve mtimes so actool can reuse the compiled catalog.
    if not path.exists() or path.read_text() != text:
        path.write_text(text)


write_if_changed(catalog / "Contents.json", json.dumps({"info": info}))
seen = set()

def add_icon(name, artwork):
    asset = catalog / f"{name}.imageset"
    seen.add(asset)
    asset.mkdir(exist_ok=True)
    write_if_changed(asset / "icon.svg", artwork)
    write_if_changed(asset / "Contents.json", json.dumps({
        "info": info, "images": [{"idiom": "universal", "filename": "icon.svg"}],
        "properties": {"preserves-vector-representation": True, "template-rendering-intent": "template"},
    }))


for group in ("event", "unofficial", "puzzle"):
    for svg in sorted((source / group).glob("*.svg")):
        artwork = re.sub(r"<svg\b[^>]*>", lambda m: '<svg width="22" height="22"' +
                         re.sub(r'\s(?:width|height)="[^"]*"', "", m[0][4:]), svg.read_text(), count=1)
        add_icon(f"{group}-{svg.stem}", artwork)

# cap sync copies the SVGs rendered by the web component registry into the iOS bundle.
menu_icons = Path(__file__).resolve().parents[1] / "ios/App/App/public/timer-menu-icons"
for svg in sorted(menu_icons.glob("*.svg")):
    add_icon(svg.stem, svg.read_text())

home = json.loads((source.parents[1] / "app-ui/src/artwork/home-toolbar-icons.json").read_text())
for name, path in home["paths"].items():
    size = home["size"]
    add_icon(f"home-toolbar-{name}", f'<svg xmlns="http://www.w3.org/2000/svg" width="{size}" height="{size}" viewBox="{home["viewBox"]}"><path d="{path}"/></svg>')

for stale in set(catalog.glob("*.imageset")) - seen:
    (stale / "icon.svg").unlink()
    (stale / "Contents.json").unlink()
    stale.rmdir()
