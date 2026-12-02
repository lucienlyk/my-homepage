from html import escape

def opening(achievements, deliveries):
    cards = []
    keys = ("service", "record", "community")
    metrics = ("60 万 GMV", "数千万级营收", "300+ 种子用户")
    for key, metric, (title, text) in zip(keys, metrics, achievements):
        cards.append(f'<a class="achievement-entry" data-room-go="{key}" href="#history"><span>{title}</span><strong>{metric}</strong><i aria-hidden="true">↗</i></a>')
    jobs = {
        "service": ("武汉子云飞文化科技有限公司 · 产品总监", "带队做社区服务，从社区活动验证需求，再把服务推广到更多社区。"),
        "record": ("北京向量方程科技有限公司 · 产品负责人", "把课件解析、讲稿生成、数字人讲解和视频生成串成一条录课流程。"),
    }
    panels = []
    for key, (title, text) in zip(keys, achievements):
        more = '<a data-case data-case-title="启发涌现" href="cases/insflow.html">进入启发涌现 ↗</a> <a data-case data-case-title="极客 Labs" href="cases/geek-labs.html">进入极客 Labs ↗</a>' if key=="community" else ''
        experience = ""
        if key in jobs:
            company, role = jobs[key]
            experience = f'<details><summary>当时在哪里做这件事</summary><h3>{company}</h3><p>{role}</p></details>'
        panels.append(f'<div data-room-panel="{key}" hidden><h2>{title}</h2><p>{text}</p>{experience}{more}</div>')
    project_links = "".join(f'<a data-case data-case-title="{escape(name)}" href="cases/{escape(key)}.html">{escape(name)} ↗</a>' for key, name in deliveries)
    return f"""
    <section id="workspace" class="night-stage" aria-label="可旋转的夜间工作室">
      <div class="room-copy">
        <div data-room-panel="home"><h2>夜间工作室</h2><h3>历史战绩</h3><div class="achievement-list">{''.join(cards)}</div></div>
        {''.join(panels)}
        <div data-room-panel="desk" hidden><h2>产品工作台</h2><p>在这里打开已交付的产品，或坐到活动现场的返看屏前。</p>
          <button data-room-go="event">坐到演示台前 ↗</button><a href="#works">查看全部产品 ↗</a><details><summary>产品目录</summary><div class="project-links">{project_links}</div></details><details><summary>过往公司经历</summary><div class="project-links"><button data-room-go="service">武汉子云飞 · 社区服务 ↗</button><button data-room-go="record">北京向量方程 · 数字人录课 ↗</button></div></details></div>
        <div data-room-panel="event" hidden><h2>现场演示台</h2><p>按下红键，看看一场抽奖怎样从等待走到揭晓。</p><button data-event-action="draw">按红键抽奖</button><button data-event-action="screen">放大返看屏</button><button data-event-action="notes">翻开场记本</button><p class="game-state" aria-live="polite"></p></div>
        <div data-room-panel="door" hidden><h2>街角的门</h2><p>门外停着一辆小车。沿街开一段，到喜欢的作品前停下。</p><a href="#interactions">出门逛街区 ↗</a></div>
        <button class="room-back" data-room-go="home" hidden>← 回到全景</button>
      </div>
      <div class="room-image" data-world="room" aria-label="工作室三维场景，可拖动旋转、点取展品">
        <div class="world-canvas"></div><div class="world-hit"></div>
      </div>
      <div class="room-tools"><span class="world-hint">拖动旋转 · 点物件靠近</span><div class="room-links"><button data-room-go="desk">工作台</button><button data-room-go="door">街区入口</button><button data-room-go="home" data-reset-room aria-label="重置工作室视角">重置视角</button></div></div>
    </section>
    <noscript><p><a href="#works">查看产品交付</a> · <a href="#interactions">进入作品街区</a></p></noscript>
    <dialog class="studio-dialog" id="event-dialog"><header><h2 data-dialog-title>现场返看屏</h2><button data-close-event>返回演示台</button></header>
      <div class="event-frame"></div><article class="scene-notes" hidden><h3>为什么单独留下现场抽奖？</h3>
      <p>报名之后，主办者和参会者会在现场重新相遇。抽奖时，大家一起看同一块屏幕，能不能看懂规则、等得住、看清揭晓的结果，都取决于这个过程怎么呈现。</p>
      <p>桌上的红键连接模力工场的原版互动回放，参与者与奖品使用模拟数据。</p><a data-case data-case-title="模力工场活动平台" href="cases/meet.html">读模力工场活动平台案例 ↗</a></article></dialog>"""

def street(groups, units):
    places = []
    buildings = []
    for key, name, ids in groups:
        links = ''.join(f'<li><a href="interactions/{ident}.html" id="canvas-{ident}">{escape(units[ident][1])}<span aria-hidden="true">↗</span></a></li>' for ident in ids)
        places.append(f'<a href="#tour-{key}" data-drive="{key}">{name}</a>')
        buildings.append(f'<details class="street-stop" id="tour-{key}" data-stop="{key}"><summary>{name}</summary><ul>{links}</ul></details>')
    return f"""
    <section class="section street-section" id="interactions" aria-labelledby="interactions-title">
      <div class="street-heading"><h2 id="interactions-title">交互探索</h2><p>点路面开车，点建筑前往作品。</p></div>
      <div class="street-art" data-world="street" aria-label="可以点路面开车游览的作品街区"><div class="world-canvas"></div><div class="world-hit"></div></div>
      <div class="drive-bar"><p id="drive-status" aria-live="polite">小车停在街口。</p><a id="enter-building" href="#street-directory" hidden>进入作品 ↗</a><button id="street-overview">街区全景</button></div>
      <nav class="places" aria-label="开往街区地点">{''.join(places)}</nav><div id="street-directory">{''.join(buildings)}</div>
    </section>"""
