#!/usr/bin/env python3
"""
clip-check —— 检查"元素被祖先 overflow 容器裁掉"的问题。

为什么需要它：这类 bug 在浏览器里表现为"某条边被硬切了一刀"，
但看不出是哪一层在裁。肉眼只能觉得"这块有点怪"，量不出被谁切。
换主题时最容易冒出来，因为默认主题大部分阴影是 none，而蓝主题有
`0 0 0 3px 白` 的白描边、蓝主题每个阴影都带白环。

做法：往 prototype/index.html 注入一段测量脚本，用无头 Chrome 跑一次。
遍历所有带 box-shadow / outline 的元素，向上找最近的非 visible overflow 祖先，
比对两者 rect，凡是超出容器可视区的就报出来。

用法：
    python3 prototype/checks/clip-check.py                        # blue 主题 + 首页
    python3 prototype/checks/clip-check.py --all                  # 两主题 × 七屏 全跑
    python3 prototype/checks/clip-check.py --skin blue --screen pay

退出码：发现问题返回 1，干净返回 0，跑不起来返回 2。
"""

import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

HERE = os.path.dirname(os.path.abspath(__file__))
PROTO = os.path.dirname(HERE)
CHROME_CANDIDATES = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
    "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
]

PROBE = """<script>
window.addEventListener('load', function () {
  function ovOf(el) {
    var cs = getComputedStyle(el);
    return cs.overflowY !== 'visible' ? cs.overflowY : cs.overflowX;
  }
  /* 阴影向左右各扩出去多少像素。只算非 inset 的外阴影：
     向右扩 = |offset-x| + spread + blur / 2
     （blur 不是扩散距离，要除以 2；这一点之前判断错过） */
  function hExtent(cs) {
    var out = 0;
    var shadow = cs.boxShadow;
    if (shadow && shadow !== 'none') {
      shadow.split(/,(?![^(]*\\))/).forEach(function (part) {
        if (part.indexOf('inset') >= 0) return;
        var nums = part.match(/-?[\d.]+px/g) || [];
        var ox = parseFloat(nums[0] || 0);
        var blur = parseFloat(nums[2] || 0);
        var spread = parseFloat(nums[3] || 0);
        out = Math.max(out, Math.abs(ox) + spread + blur / 2);
      });
    }
    if (cs.outlineStyle.indexOf('solid') >= 0) {
      var w = parseFloat(cs.outlineWidth) || 0;
      var off = parseFloat(cs.outlineOffset) || 0;
      out = Math.max(out, Math.max(0, w + off));
    }
    return out;
  }
  function findClipper(el, box, ext) {
    var p = el.parentElement;
    while (p && p !== document.body && p !== document.documentElement) {
      var ov = ovOf(p);
      if (ov && ov !== 'visible') {
        var r = p.getBoundingClientRect();
        var cs = getComputedStyle(p);
        var pScale = p.offsetWidth > 0 ? r.width / p.offsetWidth : 1;
        var bL = (parseFloat(cs.borderLeftWidth) || 0) * pScale;
        var bR = (parseFloat(cs.borderRightWidth) || 0) * pScale;
        /* 只比水平方向：垂直方向的"超出"多半是滚动内容，不是裁切。
           安全边界 = 容器的 padding box 外沿（border box 减边框宽度）。
           内边距是容器内部空间，阴影落在内边距里是安全的，不该报。 */
        var overRight = (box.right + ext) - (r.right - bR);
        var overLeft = (r.left + bL) - (box.left - ext);
        if (overRight > 0.5 || overLeft > 0.5) {
          return { by: (p.className && p.className.toString()) || p.tagName.toLowerCase(),
                   right: +overRight.toFixed(1), left: +overLeft.toFixed(1) };
        }
        return null;
      }
      p = p.parentElement;
    }
    return null;
  }
  var hits = [];
  Array.prototype.forEach.call(document.querySelectorAll('*'), function (el) {
    var cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || cs.opacity === '0') return;
    var ext = hExtent(cs);
    if (ext <= 0) return;
    var box = el.getBoundingClientRect();
    if (!box.width || !box.height) return;
    if (el.offsetWidth > 0) ext *= box.width / el.offsetWidth;
    var c = findClipper(el, box, ext);
    if (c) {
      hits.push({
        el: (el.className && el.className.toString().trim().split(/\\s+/).join('.')) || el.tagName.toLowerCase(),
        id: el.id || '',
        ext: +ext.toFixed(1),
        by: (c.by || '').trim().split(/\\s+/).join('.'),
        over: 'L' + c.left + ' R' + c.right
      });
    }
  });
  var out = document.createElement('pre');
  out.id = '__clip_probe__';
  out.textContent = JSON.stringify(hits);
  out.style.display = 'none';
  document.documentElement.appendChild(out);
});
</script>
"""


# 已知无害：设计上就该裁，或者裁掉的部分肉眼不可见。
# 加进来之前先确认真的是"应该裁"，不是"裁了也没人说"。
WHITELIST = [
    ("rart", "is-mystery"),   # 盲盒卡要裁出左右打孔缺口，缩略图的 1.8px 阴影是代价
]


def is_known(el, by):
    for e, b in WHITELIST:
        if e in el and b in by:
            return True
    return False


def find_chrome():
    for p in CHROME_CANDIDATES:
        if os.path.exists(p):
            return p
    return None


def run_case(chrome, skin, screen, demo):
    index = os.path.join(PROTO, "index.html")
    with open(index, encoding="utf-8") as f:
        html = f.read()

    tmp_html = os.path.join(PROTO, "_clipcheck.html")
    with open(tmp_html, "w", encoding="utf-8") as f:
        f.write(html.replace('<script src="app.js" defer>', PROBE + '<script src="app.js" defer>'))

    tmp_dir = tempfile.mkdtemp(prefix="clipcheck_")
    url = "file://%s?skin=%s&screen=%s&demo=%s" % (tmp_html, skin, screen, demo)
    try:
        out = subprocess.run(
            [chrome, "--headless", "--disable-gpu", "--no-sandbox",
             "--user-data-dir=" + tmp_dir, "--allow-file-access-from-files",
             "--virtual-time-budget=4500", "--window-size=390,844", "--dump-dom", url],
            capture_output=True, text=True, timeout=120
        ).stdout
    finally:
        if os.path.exists(tmp_html):
            os.remove(tmp_html)
        shutil.rmtree(tmp_dir, ignore_errors=True)

    m = re.search(r'id="__clip_probe__"[^>]*>(.*?)</pre>', out, re.S)
    if not m:
        return None
    raw = (m.group(1)
           .replace("&quot;", '"').replace("&amp;", "&")
           .replace("&lt;", "<").replace("&gt;", ">"))
    try:
        return json.loads(raw)
    except Exception:
        return None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--skin", default="blue")
    ap.add_argument("--screen", default="home")
    ap.add_argument("--demo", default="full")
    ap.add_argument("--all", action="store_true", help="两套主题 × 七个屏 × 两档数据全跑")
    args = ap.parse_args()

    chrome = find_chrome()
    if not chrome:
        print("没找到 Chrome / Chromium / Edge，无法测量。", file=sys.stderr)
        return 2

    if args.all:
        cases = [(s, sc, d) for s in ("default", "blue")
                 for sc in ("home", "pay", "code", "find", "queue", "verify", "reset")
                 for d in ("small", "full")]
    else:
        cases = [(args.skin, args.screen, args.demo)]

    total = 0
    failed_paths = 0
    for skin, screen, demo in cases:
        hits = run_case(chrome, skin, screen, demo)
        tag = "skin=%s screen=%s demo=%s" % (skin, screen, demo)
        if hits is None:
            print("  ? %s —— 没拿到测量结果（页面可能报错）" % tag)
            failed_paths += 1
            continue
        if not hits:
            continue
        seen = set()
        real = []
        for h in hits:
            key = (h.get("el"), h.get("by"))
            if key in seen:
                continue
            seen.add(key)
            if is_known(h.get("el", ""), h.get("by", "")):
                continue
            real.append(h)
        if not real:
            continue
        print("  ✗ %s" % tag)
        for h in real:
            total += 1
            name = "." + h.get("el", "?") + ("#" + h["id"] if h.get("id") else "")
            print("      %s" % name)
            print("        被 .%s 裁：%s" % (h.get("by", "?"), h.get("over", "?")))

    if failed_paths:
        print("\n有 %d 个用例没跑出结果。" % failed_paths, file=sys.stderr)

    if total == 0 and failed_paths == 0:
        print("干净：%d 个用例，没有元素被祖先 overflow 裁掉。" % len(cases))
        return 0

    if total:
        print("\n共 %d 处被裁。" % total)
        print("修法：给容器留内边距 / 把阴影 spread 收负 / 该元素本来不需要阴影就写 none。")
        print("判定公式：向右扩 = offset-x + spread + blur/2，要小于容器内边距。")
    return 1 if total else 2


if __name__ == "__main__":
    sys.exit(main())
