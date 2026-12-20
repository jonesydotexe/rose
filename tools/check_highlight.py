"""Exercise the unpublished module using in-memory browser routes."""
from pathlib import Path
from playwright.sync_api import sync_playwright

origin = "https://rose.invalid/"
modules = {origin + p.name: p.read_text() for p in Path("core/lexical").glob("*.mjs")}


def serve(route):
    url = route.request.url
    if url == origin:
        route.fulfill(content_type="text/html", body="<main></main>")
    elif url in modules:
        route.fulfill(content_type="text/javascript", body=modules[url])
    else:
        route.abort()


with sync_playwright() as automation:
    for engine in [automation.chromium, automation.webkit]:
        browser = engine.launch()
        page = browser.new_page()
        page.route("**/*", serve)
        page.goto(origin)
        page.evaluate(r"""async () => {
          const {highlight,checkVocabulary} = await import('./constraints.mjs');
          const box = document.querySelector('main');
          const empty = {lookup:()=>[]};
          const roots = {lookup:key=>key==='not'?[{stage:2,id:'RV-002'}]:
            key==='be'?[{stage:1,id:'RV-001'}]:[]};
          const text = '🙂 <img src=x>  not\nbe';
          highlight(box,checkVocabulary(text,1,roots,empty,empty));
          const mark = box.querySelector('mark[data-status=above]');
          if (box.textContent!==text || box.querySelector('img') ||
              mark.textContent!=='not' || !mark.getAttribute('aria-label').includes('U2'))
            throw Error('Incorrect source rendering');
          highlight(box,checkVocabulary('not be',2,roots,empty,empty));
          if (box.textContent!=='not be' || box.querySelector('mark'))
            throw Error('Stale marks');
        }""")
        browser.close()
        print(engine.name, "highlight passed")
