from pathlib import Path
import base64
from html import escape

base = Path(__file__).resolve().parent
web = base / "web"
html = (web / "shell.html").read_text(encoding="utf-8")
license_text = escape((web / "FONT-LICENSE.txt").read_text(encoding="utf-8"))
html = html.replace(
    "</body>", '<pre hidden id="font-license">' + license_text + "</pre>\n</body>"
)
css = (
    (web / "style.css")
    .read_text(encoding="utf-8")
    .replace(
        "FONT_HERE", base64.b64encode((web / "jakarta.woff2").read_bytes()).decode()
    )
)
js = "\n".join(
    (web / f"{p}.js").read_text(encoding="utf-8")
    for p in ("art", "state", "view", "actions")
)
out = base / "android/app/src/main/assets/index.html"
out.parent.mkdir(parents=True, exist_ok=True)
page = html.replace("/*CSS*/", css).replace("/*JS*/", js)
out.write_text(page, encoding="utf-8")
# Copy published by GitHub Pages (main branch, /docs folder).
(base / "docs/index.html").write_text(page, encoding="utf-8")
print(out)
