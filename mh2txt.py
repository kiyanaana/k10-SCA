"""Convert saved EDGAR .mhtml filings to plain text: python3 mh2txt.py <input_dir> <output_dir>
File names like kroger-2024-k-10.mhtml -> kroger-2024.txt"""
import sys, email, re, glob, os, html
from email import policy

def conv(p):
    m = email.message_from_binary_file(open(p, 'rb'), policy=policy.default)
    raw = None
    for part in m.walk():
        if part.get_content_type() == 'text/html':
            raw = part.get_payload(decode=True); break
    if raw is None: raise ValueError(f"no HTML part in {p}")
    try: body = raw.decode('utf-8')
    except UnicodeDecodeError: body = raw.decode('cp1252', errors='replace')   # EDGAR files often use 0x92 apostrophes
    body = re.sub(r'(?is)<(script|style|ix:header).*?</\1>', '', body)
    body = re.sub(r'(?i)</(p|div|tr|li|h\d)>', '\n', body)
    body = re.sub(r'(?s)<[^>]+>', ' ', body)
    t = html.unescape(body).replace('\xa0', ' ')
    return re.sub(r'\n\s*\n+', '\n', re.sub(r'[ \t]+', ' ', t))

def short_name(path):
    m = re.match(r'(.+?)-(\d{4})', os.path.basename(path))
    return f"{m.group(1)}-{m.group(2)}" if m else os.path.splitext(os.path.basename(path))[0]

def convert_dir(src, dst):
    os.makedirs(dst, exist_ok=True); n = 0
    for p in sorted(glob.glob(os.path.join(src, '*.mhtml'))):
        t = conv(p); name = short_name(p)
        open(os.path.join(dst, name + '.txt'), 'w', encoding='utf-8').write(t)
        print(f"  {name}: {len(t.split()):,} words"); n += 1
    return n

if __name__ == "__main__":
    convert_dir(sys.argv[1] if len(sys.argv) > 1 else 'filings', sys.argv[2] if len(sys.argv) > 2 else 'txt')
