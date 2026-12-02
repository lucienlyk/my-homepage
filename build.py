from html import escape
import json
from os import getenv
from pathlib import Path
import re
from shutil import copyfile

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
CASES = json.loads((ROOT / "cases.json").read_text(encoding="utf-8"))
DEMOS = (
    ("14-moli-town-map-characters", "模力小镇", "空间", "在地图里移动，点开角色、地点和应用。"),
    ("04-meet-live-lottery", "现场抽奖", "现场", "用演示名单抽一轮，看看候选怎样变成揭晓结果。"),
    ("11-insflow-emergence-transition", "启发涌现的关联过渡", "关系", "播放从关联节点到涌现视图的一段过渡。"),
    ("03-wish-confetti", "许愿成功撒花", "反馈", "播放感谢窗和彩带，关掉后可以重播。"),
    ("09-insflow-first-inspiration", "第一次启发", "引导", "逐步查看一个问题怎样遇到第一条启发。"),
    ("15-geeklabs-barrage-voting", "极客 Labs 弹幕投票", "共建", "从一条理由进入讨论，试投一票或撤回。"),
    ("ai-workflow", "AI 产品执行循环", "方法", "看 11 个节点的循环回放，再用成长教练案例走一遍。"),
    ("ai-method", "AI 项目方法原理图", "方法", "切换总览和成长教练案例，点节点或单步看关系。"),
    ("01-main-site-helpers", "首页小帮手", "探索", "拖动角色，打开对应的应用介绍。"),
    ("02-miniapp-login-burst", "登录成功动效", "反馈", "看用户登录成功后如何收到反馈。"),
    ("05-meet-city-switcher", "城市切换", "导航", "切换城市，再打开具体的活动。"),
    ("06-meet-squirrel-empty", "松鼠空态", "空态", "回看最新活动没有内容时的页面。"),
    ("07-meet-creator-stage", "创作者舞台", "现场", "回看作品发布会开场时的舞台。"),
    ("08-insflow-case-arc", "半弧卡片", "导航", "拖动或用方向键切换启发案例。"),
    ("10-insflow-network-focus", "启发网络", "关系", "点一个节点看它的直接关系，也可以缩放。"),
    ("12-insflow-before-after", "启发前后对比", "对比", "拖动分界线，再切到另一个场景。"),
    ("13-geeklabs-name-engraving", "共建者刻名", "反馈", "重播一段共建者刻名和上墙动画。"),
)
NAV = (("works", "产品交付"), ("business", "业务探索"), ("labs", "产品探索"), ("interactions", "交互探索"))
BUSINESS_CASES = [case for case in CASES if case["section"] == "business"]
DELIVERY_NAMES = (
    ("meet", "AI 活动"),
    ("main-site", "AI 应用/skill"),
    ("model", "token 中转"),
    ("opc", "OPC 社区"),
    ("wish", "许愿池"),
    ("insflow", "启发涌现"),
    ("geek-labs", "极客 labs"),
    ("shiliu", "石榴 AI"),
    ("vibeknow", "VibeKnow（早期）"),
)
SECTIONS = {
    "works": ("works", "产品交付", "成型产品的用户路径、我的工作与交付结果。"),
    "business": ("business", "业务探索", "六个方向，沿需求、方案、商业模式、增长和壁垒逐项拆解。"),
    "products": ("labs", "产品探索", "已有的实验和还没开发的设想。每个案例说明关键假设与怎么验证。"),
}
TOUR_GROUPS = (
    ("agicamp", "模力工场", ("14-moli-town-map-characters", "01-main-site-helpers", "02-miniapp-login-burst", "03-wish-confetti")),
    ("events", "模力工场活动平台", ("04-meet-live-lottery", "05-meet-city-switcher", "06-meet-squirrel-empty", "07-meet-creator-stage")),
    ("labs", "极客 Labs", ("13-geeklabs-name-engraving", "15-geeklabs-barrage-voting")),
    ("insflow", "启发涌现", ("09-insflow-first-inspiration", "08-insflow-case-arc", "10-insflow-network-focus", "11-insflow-emergence-transition", "12-insflow-before-after")),
    ("methods", "AI 工作方法", ("ai-workflow", "ai-method")),
)
UNITS = {item[0]: item for item in DEMOS}
ACTIVITY_CASES = ("event-cli", "event-design-agent", "event-copying")
SITES = {
    "meet": ("访问活动平台", "https://meet.agicamp.com/"),
    "main-site": ("访问模力工场", "https://agicamp.com/"),
    "model": ("访问模型广场", "https://model.agicamp.com/"),
    "opc": ("访问 OPC 社区", "https://opc.agicamp.com/"),
    "wish": ("访问许愿池", "https://wish.agicamp.com/"),
    "shiliu": ("访问石榴 AI 官网", "https://shiliu.chat/"),
    "vibeknow": ("访问 VibeKnow 官网", "https://vibeknow.com/"),
    "geek-labs": ("访问极客 Labs", "https://labs.agicamp.com/"),
}
PHONE = "18500277577"
EMAIL = "lucien.lyk@outlook.com"
SLOGAN = "顶级折腾家，灵感永动机。"
SLOGAN_LINE = "AI 时代想法最重要，而我想法无限多。"


def website(case_id, style):
    if case_id not in SITES:
        return ""
    label, url = SITES[case_id]
    return f'<a class="{style}" href="{url}" target="_blank" rel="noopener" aria-label="{label}">{label} ↗</a>'


def contact_dialog():
    return f"""
    <dialog class="contact-dialog" id="contact" aria-labelledby="contact-title" data-contact>
      <div class="contact-bar">
        <h2 id="contact-title">联系我</h2>
        <form method="dialog"><button type="submit" aria-label="关闭联系方式" autofocus>×</button></form>
      </div>
      <dl class="contact-methods">
        <div><dt>电话</dt><dd><a href="tel:{PHONE}">{PHONE}</a></dd></div>
        <div><dt>邮箱</dt><dd><a href="mailto:{EMAIL}">{EMAIL}</a></dd></div>
      </dl>
    </dialog>"""


def clean(value):
    return escape(value, quote=True)

def filing_link():
    number = getenv("ICP_FILING_NUMBER", "").strip()
    if not number:
        return ""
    if not re.fullmatch(r"[\u4e00-\u9fff]ICP备\d+号(?:-\d+)?", number):
        raise ValueError("Use the exact ICP filing number from the approved order")
    return f' <a href="https://beian.miit.gov.cn/" target="_blank" rel="noopener">{clean(number)}</a>'

def write(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(value, encoding="utf-8")

def header(base, assets):
    tag = "h1" if not base else "span"
    links = "".join(f'<a href="{base}#{anchor}">{title}</a>' for anchor, title in NAV)
    return f"""
    <header class="topbar">
      <div class="site-shell topbar-inner">
        <div class="nav-identity">
          <button type="button" class="portrait-button" data-open-portrait aria-label="放大刘禹阔的头像" aria-haspopup="dialog" aria-controls="portrait-dialog">
            <img class="portrait" src="{assets}assets/avatar.jpg" alt="" width="1254" height="836">
          </button>
          <{tag} class="nav-name"><a class="brand-mark" href="{base}#top">刘禹阔 <span>Luke</span></a></{tag}>
        </div>
        <nav class="nav-links" aria-label="主导航">{links}</nav>
        <button class="nav-cta" type="button" data-open-contact aria-haspopup="dialog" aria-controls="contact">联系我</button>
      </div>
    </header>"""

def footer_background():
    # Keep the Token Plan quick-setup star positions and timing.
    stars = (
        (4, 8, 3, 7.1, -4.8), (12, 14, 8, 9.3, -1.7), (20, 6, 5, 6.4, -3.5),
        (7, 26, 5, 10.7, -7.6), (25, 23, 3, 8.2, -.8), (3, 35, 3, 6.9, -5.5),
        (76, 8, 5, 9.9, -6.8), (88, 13, 8, 7.7, -2.6), (96, 5, 3, 10.3, -8.5),
        (92, 28, 5, 6.2, -4.3), (83, 30, 3, 8.7, -1.3), (5, 66, 5, 7.4, -5.2),
        (15, 74, 3, 10.9, -3.9), (8, 88, 8, 8.5, -6.1), (23, 91, 5, 6.7, -.5),
        (30, 96, 3, 9.6, -7.3), (86, 62, 5, 10.5, -2.4), (95, 70, 3, 7.9, -5.8),
        (89, 83, 8, 6.1, -1.9), (78, 91, 5, 9.1, -6.5), (96, 95, 8, 8.9, -4.1),
        (68, 94, 5, 10.1, -8.1),
    )
    points = []
    for index, (x, y, size, duration, delay) in enumerate(stars):
        glow = " footer-star-glow" if index in {1, 9, 13, 18} else ""
        points.append(
            f'<span class="footer-star{glow}" style="--star-x:{x}%;--star-y:{y}%;'
            f'--star-size:{size}px;--star-duration:{duration}s;--star-delay:{delay}s"></span>'
        )
    return '\n  <div class="footer-ambient" aria-hidden="true">' + "".join(points) + "</div>"

def page(title, css_base, home_base, body, description="", *, animated_footer=False):
    return f"""<!doctype html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="description" content="{clean(description)}">
  <title>{clean(title)}</title>
  <link rel="stylesheet" href="{css_base}site.css">
  <script src="{css_base}site.js" defer></script>
</head>
<body>
{header(home_base, css_base)}
{body}
<footer class="site-shell footer" id="footer">{footer_background() if animated_footer else ""}
  <p class="footer-slogan">{SLOGAN}<span>{SLOGAN_LINE}</span></p>
  <address class="footer-contact" aria-label="联系方式">
    <a href="tel:{PHONE}">{PHONE}</a>
    <a href="mailto:{EMAIL}">{EMAIL}</a>
  </address>
  {filing_link()}
</footer>
{contact_dialog()}
<dialog class="portrait-dialog" id="portrait-dialog" aria-label="刘禹阔 Luke 的照片">
  <form method="dialog"><button type="submit" autofocus aria-label="关闭大图">×</button></form>
  <img src="{css_base}assets/avatar.jpg" alt="刘禹阔 Luke 的肖像" width="1254" height="836" loading="lazy">
</dialog>
</body>
</html>
"""

def media(filename, title, prefix="", eager=False):
    if not filename:
        return ""
    return f'<div class="work-media"><img src="{prefix}assets/{clean(filename)}" alt="{clean(title)}" loading="{"eager" if eager else "lazy"}" decoding="async"></div>'

def flow_art(case):
    steps = case.get("flow")
    if not steps:
        return ""
    label = "业务路径" if case["section"] == "business" else "产品设想流程"
    items = "".join(f'<li>{clean(step)}</li>' for step in steps)
    return f'<div class="flow-art"><ol aria-label="{label}">{items}</ol></div>'

def arrow():
    return '<span class="card-arrow" aria-hidden="true">↗</span>'

def card(case, style, with_media=False, name=None, anchor=None):
    title = clean(name if name is not None else case["title"])
    cover = media(case.get("image"), title) if with_media else ""
    href = "cases/" + case["id"] + ".html"
    card_id = anchor or f'card-{case["id"]}'
    title_id = f'{card_id}-title'
    source = case.get("image")
    preview = f' data-work-preview="assets/{clean(source)}"' if with_media and source else ""
    first_sentence, period, _ = case["summary"].partition("。")
    summary = f'<p class="work-desc">{clean(first_sentence + period)}</p>'
    return f"""
    <a class="{style}" href="{href}" data-case id="{card_id}" aria-labelledby="{title_id}"{preview}>
      {cover}<div class="item-copy">
        <h3 class="work-name" id="{title_id}">{title}</h3>
        {summary}
      </div>{arrow() if with_media else ""}
    </a>"""

def intro():
    scenes = (
        ("做产品", "我做产品", "跑通用户心智，体验丝滑，拉高用户价值与业务价值。", "works"),
        ("做业务", "我做创新业务", "拆解关键假设，用最小成本验证高风险项。先胜而后求战。", "business"),
        ("用 AI", "我用 AI ", "不做重复事儿，建立可产生复利的循环与迁移能力。", "tour-methods"),
    )
    selectors = "".join(
        f'<button type="button" data-attitude="{index}" data-lead="{lead}" data-phrase="{phrase}" '
        f'data-href="#{anchor}" aria-pressed="{"true" if index == 0 else "false"}">{label}</button>'
        for index, (label, lead, phrase, anchor) in enumerate(scenes)
    )
    reserve = "".join(
        f'<span class="intro-reserve" aria-hidden="true"><span class="intro-ink">在意的是 {phrase}'
        '<span class="intro-caret"></span></span></span>'
        for _, _, phrase, _ in scenes
    )
    bands = 18
    offsets = "".join(
        f'<feOffset in="SourceGraphic" dx="0" x="0" y="{i / bands:.7f}" width="1" '
        f'height="{1 / bands + .0001:.7f}" result="band-{i}"/>'
        for i in range(bands)
    )
    merged = "".join(f'<feMergeNode in="band-{i}"/>' for i in range(bands))
    return f"""
    <section class="intro" aria-label="作品演示" data-intro>
      <div class="intro-stage" data-intro-stage data-scene="0">
        <svg class="intro-filters" width="0" height="0" aria-hidden="true" focusable="false">
          <defs><filter id="intro-slices" x="0" y="0" width="1" height="1"
            filterUnits="objectBoundingBox" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB">
            {offsets}<feMerge>{merged}</feMerge>
          </filter></defs>
        </svg>
        <div class="intro-media" data-intro-media>
          <div class="intro-scene" data-intro-shot="0">
            <iframe class="intro-creator" src="demos/07-meet-creator-stage/index.html" title="创作者舞台：用作品，建立你的个人品牌"></iframe>
          </div>
          <div class="intro-scene" data-intro-shot="1" hidden inert>
            <iframe class="intro-insflow" src="original/insflow/index.html?embed=1" title="启发涌现 InsFlow 互动首屏"></iframe>
          </div>
          <div class="intro-scene" data-intro-shot="2" hidden inert>
            <iframe class="intro-workflow" data-src="demos/ai-workflow/index.html?embed=1" title="产品设计、开发和上线一起做"></iframe>
          </div>
        </div>
        <div class="intro-typewriter">
          <a class="intro-statement" href="#works" data-intro-copy aria-label="{scenes[0][1]}在意的是{scenes[0][2]}">
            <span class="intro-lead"><span data-type-lead>{scenes[0][1]}</span></span>
            <span class="intro-words">
              {reserve}
              <span class="intro-line"><span class="intro-ink">在意的是 <span data-typed>{scenes[0][2]}</span><span class="intro-caret" aria-hidden="true"></span></span></span>
            </span>
          </a>
        </div>
        <div class="intro-selectors" role="group" aria-label="首屏画面">{selectors}</div>
      </div>
    </section>"""

def feedback():
    remarks = (
        ("项目推进", "在你这个年纪有这样的项目管理能力，非常厉害。"),
        ("判断与选择", "为什么觉得你不一样？因为你在相同的环境条件下，做了与别人完全不同的选择。"),
        ("学习与执行", "聪明、悟性高、学习能力和执行力特别强。"),
        ("独立交付", "这些事都是你一个人做的？牛逼。"),
    )
    quotes = "".join(
        f'<figure><blockquote>“{quote}”</blockquote><figcaption>{label}</figcaption></figure>'
        for label, quote in remarks
    )
    roles = "".join(f"<li>{role}</li>" for role in ("老板", "高管", "导师", "前辈", "同事"))
    return f"""
    <section class="feedback" id="feedback" aria-labelledby="feedback-title">
      <div class="feedback-head">
        <h2 id="feedback-title">别人这样评价我</h2>
        <ul class="feedback-roles" aria-label="评价者身份">{roles}</ul>
      </div>
      <div class="feedback-quotes">{quotes}</div>
      <blockquote class="feedback-last">“你是我见过最优秀的 00 后，没有之一”</blockquote>
      <button class="feedback-contact" type="button" data-open-contact aria-haspopup="dialog" aria-controls="contact">
        想听听我的缺点？来找我聊聊 <span aria-hidden="true">→</span>
      </button>
    </section>"""

def section_head(anchor, title):
    return f'<header class="section-head"><h2 id="{anchor}-title">{title}</h2></header>'

def history_section():
    achievements = (
        ("社区服务业务", "毛利 <strong>80%</strong>，亲自带队跑通所有关键卡点，0-1 到规模化，<strong>60 万 GMV</strong>。"),
        ("数字人录课", "从 0 到 1 构建产品，签下数家绝对头部客户。产品能力引发行业内跟随，某头部大厂 1:1 复刻产品。整体营收达<strong>数千万级</strong>，单个头部客户年贡献 <strong>400 万+</strong>。"),
        ("社区探索", "超级个体形式探索业务和产品，提出极客 Labs、启发涌现概念。仅有想法时邀请 <strong>50+</strong> 各行业大佬共建，0 成本获取 <strong>300+</strong> 种子用户，裂变系数达 <strong>50%</strong>。"),
    )
    cards = "".join(
        f'<article class="history-card"><h3 class="work-name">{title}</h3><p>{description}</p></article>'
        for title, description in achievements
    )
    return f"""
    <section class="section" id="history" aria-labelledby="history-title">
      {section_head("history", "历史战绩")}
      <div class="history-list">{cards}</div>
    </section>"""

def work_section():
    cases = {case["id"]: case for case in CASES}
    rows = "".join(
        card(cases[key], "work-row", with_media=True, name=name,
             anchor=f"card-work-{key}" if cases[key]["section"] != "works" else None)
        for key, name in DELIVERY_NAMES
    )
    return f"""
    <section class="section" id="works" aria-labelledby="works-title">
      {section_head("works", "产品交付")}
      <div class="work-index" data-work-index>
        <div class="work-list">{rows}</div>
        <div class="work-peek" data-work-peek aria-hidden="true">
          <div class="work-peek-media" data-work-image></div>
        </div>
      </div>
    </section>"""

def business_section():
    rows = "".join(card(case, "business-row") for case in BUSINESS_CASES)
    return f"""
    <section class="section" id="business" aria-labelledby="business-title">
      <header class="section-head business-heading">
        <h2 id="business-title">业务探索</h2>
        <a class="back-link" id="business-paths-link" href="business-paths.html">浏览业务路径</a>
      </header>
      <div class="business-list">{rows}</div>
    </section>"""

def business_paths_page():
    cards = []
    for case in BUSINESS_CASES:
        title = clean(case["title"])
        cards.append(f"""
        <a class="paths-card" href="cases/{case['id']}.html" target="_blank" rel="noopener"
          aria-label="{title}（在新标签页打开案例）">
          <h2>{title}</h2>
          {flow_art(case)}
        </a>""")
    return f"""
    <main id="top" class="paths-page" data-business-paths>
      <header class="site-shell paths-heading">
        <a class="back-link" href="index.html#business-paths-link">返回业务探索</a>
        <h1>业务路径</h1>
      </header>
      <div class="paths-viewport">
        <div class="paths-track" tabindex="0" aria-label="滚动、横滑或按左右方向键浏览业务路径">
          {''.join(cards)}
        </div>
      </div>
    </main>
    <script src="business-paths.js" defer></script>"""

def product_section():
    cases = [case for case in CASES if case["section"] == "products"]
    cards = []
    for case in cases:
        case_id, title = case["id"], clean(case["title"])
        cover = media(case.get("image"), title)
        artwork = cover or f'<div class="rail-type"><strong aria-hidden="true">{title}</strong><p>{clean(case["summary"])}</p></div>'
        cards.append(f"""
        <a class="rail-card" href="cases/{case_id}.html" id="card-{case_id}" aria-labelledby="rail-{case_id}">
          <h3 class="work-name rail-label" id="rail-{case_id}">{title}</h3>
          <div class="rail-art">{artwork}</div>
        </a>""")
    return f"""
    <section class="section rail-section" id="labs" data-rail aria-labelledby="labs-title">
      <div class="rail-sticky" data-rail-sticky>
        {section_head("labs", "产品探索")}
        <div class="rail-viewport" data-rail-viewport tabindex="0" aria-label="横向浏览产品探索">
          <div class="rail-track" data-rail-track>{"".join(cards)}</div>
        </div>
      </div>
    </section>"""

def demo_card(demo):
    identifier, title, _, _ = demo
    asset = f"assets/preview/{identifier}"
    height = 800 if identifier in {"ai-workflow", "ai-method", "08-insflow-case-arc"} else 660
    return f"""<a class="tour-item" href="interactions/{identifier}.html" id="canvas-{identifier}" data-tour-item>
        <div class="tour-preview" style="--clip-ratio:1000 / {height}">
          <img src="{asset}.webp" alt="" width="1000" height="{height}" loading="lazy" decoding="async">
          <video data-tour-clip data-src="{asset}.mp4" muted loop playsinline preload="none" aria-hidden="true"></video>
        </div>
        <div class="tour-caption"><h4>{title}</h4>{arrow()}</div>
    </a>"""

def interaction_section():
    sections = []
    controls = []
    for key, name, identifiers in TOUR_GROUPS:
        cards = [demo_card(UNITS[identifier]) for identifier in identifiers]
        packed = key in {"agicamp", "events", "insflow"}
        layout = ("tour-items tour-items-featured" if packed else "tour-items")
        items = cards[0] + '<div class="tour-support">' + "".join(cards[1:]) + '</div>' if packed else "".join(cards)
        sections.append(f"""<section class="tour-group" id="tour-{key}" aria-labelledby="tour-{key}-title">
            <h3 id="tour-{key}-title">{name}</h3>
            <div class="{layout}">{items}</div>
          </section>""")
        controls.append(f'<a href="#tour-{key}">{name}</a>')
    return f"""
    <section class="section gallery" id="interactions" aria-labelledby="interactions-title" data-gallery>
      <div class="tour-bar"><h2 id="interactions-title">交互探索</h2></div>
      <nav class="tour-nav" aria-label="交互项目">{"".join(controls)}</nav>
      <div class="tour-board">{"".join(sections)}</div>
    </section>"""

def demo_experience(identifier, case_id):
    _, title, _, _ = UNITS[identifier]
    asset = f"../assets/preview/{identifier}"
    href = f"../interactions/{identifier}.html?case={case_id}"
    return f"""
          <div class="case-experience" data-case-experience>
            <div class="case-clip">
              <video src="{asset}.mp4" poster="{asset}.webp" preload="metadata" muted loop playsinline controls data-case-clip aria-label="{title}动效预览"></video>
            </div>
            <div class="case-experience-actions">
              <a class="btn btn-primary" href="{href}" target="_blank" rel="noopener">去体验 <span aria-hidden="true">↗</span></a>
              {website(case_id, "btn btn-secondary")}
            </div>
          </div>"""

def article(case):
    anchor, section_title, _ = SECTIONS[case["section"]]
    title = clean(case["title"])
    details = []
    for idx, block in enumerate(case["blocks"], start=1):
        paragraphs = "".join(f'<p>{clean(p)}</p>' for p in block["paragraphs"])
        details.append(f'<section class="case-block" id="part-{idx}"><h2>{clean(block["title"])}</h2>{paragraphs}</section>')
    demos = []
    for demo in case.get("demos", []):
        if demo not in UNITS:
            raise ValueError(f"Unknown demo {demo} in {case['id']}")
        demos.append(f'<li><a href="../interactions/{demo}.html?case={case["id"]}" target="_blank" rel="noopener">{UNITS[demo][1]} ↗</a></li>')
    if len(demos) > 1:
        details.append('<section class="case-block case-demos"><h2>相关演示</h2><ul>' + "".join(demos[1:]) + '</ul></section>')
    links = []
    sources = list(case.get("links", []))
    for link in sources:
        if case["id"] in SITES and link["url"] == SITES[case["id"]][1]:
            continue
        if not link["url"].startswith("https://"):
            raise ValueError(f"Unsafe link in {case['id']}")
        links.append(f'<li><a href="{clean(link["url"])}">{clean(link["label"])}</a></li>')
    if links:
        details.append('<section class="case-block"><h2>公开来源</h2><ul>' + "".join(links) + '</ul></section>')
    if case["id"] in ACTIVITY_CASES:
        related = "".join(
            f'<li><a href="{item["id"]}.html">{clean(item["title"])}</a></li>'
            for item in CASES if item["id"] in ACTIVITY_CASES and item["id"] != case["id"]
        )
        details.append('<section class="case-block"><h2>相关活动探索</h2><ul>' + related + '</ul></section>')
    cover = media(case.get("image"), title, "../", eager=True) or flow_art(case)
    case_id = case["id"]
    back = f"../index.html?product={case_id}" if case["section"] == "products" else f"../index.html#card-{case_id}"
    if demos:
        cover = demo_experience(case["demos"][0], case_id)
    visit = website(case_id, "btn btn-primary") if not demos else ""
    actions = f'<div class="case-actions">{visit}</div>' if visit else ""
    return f"""
      <main id="top" class="site-shell detail-page">
        <article class="case-article" data-case-article>
          <a class="back-link" data-case-back href="{back}">返回{section_title}</a>
          <header class="case-heading">
            <h1>{title}</h1>
            <p class="case-lead">{clean(case["summary"])}</p>
            {actions}
          </header>
          {cover}{"".join(details)}
        </article>
      </main>"""

def demo_page(demo):
    identifier, title, kind, summary = demo
    previous = "#canvas-" + identifier
    direct = f"../demos/{identifier}/index.html"
    owner = next((case["id"] for case in CASES if identifier in case.get("demos", [])), "")
    visit = website(owner, "btn btn-primary")
    explanation = "演示数据" if identifier == "04-meet-live-lottery" else ("公开快照，本地试投不改变原记录" if identifier == "15-geeklabs-barrage-voting" else "")
    if identifier == "ai-method":
        explanation = "基于成长教练案例的演示，逐步查看文件怎样进入工作流程。"
    sub = f'<p class="demo-note">{explanation}</p>' if explanation else ""
    followup = ""
    if identifier == "ai-workflow":
        followup = '<p class="demo-note"><a class="back-link" href="ai-method.html" data-demo-link>用成长教练案例走一遍</a></p>'
    if identifier == "ai-method":
        followup = '<p class="demo-note"><a class="back-link" href="ai-workflow.html" data-demo-link>看 11 个节点的循环回放</a></p>'
    if identifier == "14-moli-town-map-characters":
        followup = """<details class="demo-fallback"><summary>地图加载不出来？看小镇截图</summary>
            <img src="../assets/town.webp" alt="模力小镇地图，角色与应用摊位分布在小镇里" width="1280" height="720" decoding="async">
            <a class="back-link" href="../cases/moli-town.html">阅读模力小镇案例</a></details>"""
    return f"""
      <main id="top" class="site-shell experience-page">
        <a class="back-link" href="../index.html{previous}" data-demo-back data-case="{owner}">返回交互探索</a>
        <div class="demo-heading">
          <div><p class="case-status">{kind}</p><h1>{title}</h1><p class="case-lead">{summary}</p>{sub}</div>
          <div class="demo-actions">{visit}
            <a class="btn btn-secondary" href="{direct}" target="_blank" rel="noopener">单独打开演示 ↗</a>
          </div>
        </div>
        <iframe class="experience-frame" src="{direct}" title="{title}" referrerpolicy="no-referrer"></iframe>
        {followup}
      </main>"""

def build():
    seen = set()
    for case in CASES:
        key = case["id"]
        if key in seen or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", key):
            raise ValueError(f"Invalid or duplicate case id: {key}")
        seen.add(key)
        if not case.get("blocks"):
            raise ValueError(f"No details for {key}")
        write(DIST / "cases" / (key + ".html"), page(case["title"] + " · Luke", "../", "../index.html", article(case), case["summary"]))
    home = "".join([intro(), feedback(), history_section(), work_section(), business_section(), product_section(), interaction_section()])
    dialog = """
      <dialog class="case-drawer" aria-labelledby="drawer-title">
        <div class="drawer-bar">
          <h2 class="sr-only" id="drawer-title">案例详情</h2>
          <button type="button" class="drawer-close" data-close>关闭</button>
        </div>
        <div class="drawer-content" data-drawer-content aria-live="polite"></div>
      </dialog>"""
    write(DIST / "index.html", page("刘禹阔 Luke · 产品与实验", "", "", '<main id="top" class="site-shell">' + home + '</main>' + dialog, "刘禹阔的产品交付、商业判断、产品探索与交互作品。", animated_footer=True))
    write(DIST / "business-paths.html", page("业务路径 · Luke", "", "index.html", business_paths_page()))
    for demo in DEMOS:
        write(DIST / "interactions" / (demo[0] + ".html"), page(demo[1] + " · Luke", "../", "../index.html", demo_page(demo), demo[3]))
    for name in ("site.css", "site.js", "business-paths.js"):
        copyfile(ROOT / name, DIST / name)
    print(f"Built {len(CASES)} cases, {len(DEMOS)} interactions.")

if __name__ == "__main__":
    build()
