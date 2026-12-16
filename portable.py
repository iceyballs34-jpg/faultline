"""Export a portable HTML file. Run with Python 3 from any directory."""
import base64
from pathlib import Path
import re

root = Path(__file__).resolve().parent


def read(name):
    return (root / name).read_text(encoding="utf-8")


def inline_script(name):
    source = read(name)
    if "</script" in source.lower():
        raise ValueError("Unexpected script terminator in " + name)
    return "<script>\n" + source + "\n</script>"


def inline_font(match):
    encoded = base64.b64encode((root / match[1]).read_bytes()).decode("ascii")
    return "url(data:font/woff2;base64," + encoded + ")"


html = read("index.html")
css = re.sub(r'url\(["\']?(fonts/[\w-]+\.woff2)["\']?\)', inline_font, read("style.css"))
html = re.sub(r'<link rel="stylesheet" href="style\.css"\s*/?>', lambda _: "<style>\n" + css + "\n</style>", html)
libraries = "\n".join(inline_script(name) for name in ("vendor/three.min.js", "vendor/cannon.min.js"))
licenses = sorted(root.glob("*/*-LICENSE.txt"))
notices = "\n".join(path.name + "\n" + read(path) for path in licenses)
html = html.replace("</head>", "<!-- Third-party notices\n" + notices.replace("-->", "--&gt;") + "\n-->\n</head>")
html = html.replace('<script src="src/layout.js">', libraries + '\n<script src="src/layout.js">')
html = re.sub(r'<script src="(src/[\w-]+\.js)"></script>', lambda m: inline_script(m[1]), html)
if 'src="src/' in html or "url(fonts/" in html or '<link rel="stylesheet"' in html:
    raise ValueError("Unresolved local resource")
out = root.parent / "Faultline.html"
if out.exists():
    raise FileExistsError("Move the previous export before creating another one.")
out.write_text(html, encoding="utf-8")
print(out)
