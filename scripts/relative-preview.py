"""Makes a copy of dist/ that works from any folder on a preview host, then checks that every file it asks for exists.
  python3 scripts/relative-preview.py dist ../preview

What changes in the copy: links become relative, the _astro folder becomes astro (some hosts refuse names that
start with an underscore), and the host files _headers and _redirects are left out. Do not edit the copy by hand.
Only addresses in the HTML and CSS can be changed, so a script must read a file's address from the page. One written
in the script itself would point at the wrong place in the copy, and stops this step.
"""
import os, re, shutil, sys

src, root = sys.argv[1], sys.argv[2]
ASSETS = 'astro'
shutil.rmtree(root, ignore_errors=True)
shutil.copytree(src, root, ignore=shutil.ignore_patterns('_headers', '_redirects'))
os.rename(os.path.join(root, '_astro'), os.path.join(root, ASSETS))


def rel(path, depth):
    """Site path such as /2027/#day-1 as a relative path from a page that is `depth` folders down."""
    path, _, anchor = path.partition('#')
    p = re.sub(r'^/(_astro/)?', lambda m: ASSETS + '/' if m.group(1) else '', path)
    if p == '' or p.endswith('/'):
        p += 'index.html'
    return ('../' * depth or './') + p + ('#' + anchor if anchor else '')


def convert_html(s, depth):
    s = re.sub(r'(href|src|data-full)="(/(?!/)[^"]*)"', lambda m: f'{m[1]}="{rel(m[2], depth)}"', s)
    s = re.sub(r'srcset="([^"]*)"', lambda m: 'srcset="' + ', '.join(
        ' '.join([rel(x.split()[0], depth), *x.split()[1:]]) for x in m[1].split(',')) + '"', s)
    return re.sub(r'content="0; url=(/[^"]*)"', lambda m: f'content="0; url={rel(m[1], depth)}"', s)


missing = []
fixed_path = re.compile(r'''["'`(=\s]/(?:_astro|brand|media)/[^"'`)\s]*''')
for folder, _, files in os.walk(root):
    where = os.path.relpath(folder, root)
    depth = 0 if where == '.' else len(where.split(os.sep))
    for name in files:
        if not name.endswith(('.html', '.css', '.js')):
            continue
        file = os.path.join(folder, name)
        s = open(file).read()
        if name.endswith('.js'):
            missing += [f'{os.path.relpath(file, root)} has a fixed address: {p[1:]}' for p in fixed_path.findall(s)]
            continue
        s = convert_html(s, depth) if name.endswith('.html') else re.sub(r'url\((/[^)]*)\)', lambda m: f'url({rel(m[1], depth)})', s)
        open(file, 'w').write(s)
        missing += [f'{os.path.relpath(file, root)} has a fixed address: {p[1:]}' for p in fixed_path.findall(s)]
        if name.endswith('.html'):
            for link in re.findall(r'(?:href|src|data-full)="(\.[^"#]*)', s):
                if not os.path.exists(os.path.join(folder, link)):
                    missing.append(f'{os.path.relpath(file, root)} asks for {link}')

if missing:
    sys.exit('Preview is broken:\n  ' + '\n  '.join(missing))
print(f'Preview ready in {root}')
