"""Offline mobile acceptance using the production builder and a synthetic registry."""
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright, expect

from build_workbench import build
import registry
from test_registry import Registry


def fixture():
    case = Registry()
    case.setUp()
    words = 'be not to or i you it is'.split()
    for row in case.data['records']:
        rank = row['teaching_rank']
        if rank and rank <= 8:
            row['source']['word'] = words[rank-1]
    return registry.migrate(case.data)


def check(browser, url, width, height):
    context = browser.new_context(viewport=dict(width=width, height=height),
                                  is_mobile=True, has_touch=True, offline=True)
    page = context.new_page()
    page.set_default_timeout(6000)
    failures = []
    page.on('pageerror', lambda error: failures.append(str(error)))
    page.on('request', lambda request: failures.append(request.url)
            if request.url.startswith(('http:', 'https:')) else None)
    page.goto(url)
    loc = page.locator
    expect(loc('#total')).to_have_text('512 / 512')
    loc('#editor').fill('to be or not to be')
    loc('#stage').select_option('2')
    expect(loc('#summary')).to_have_text('Above ceiling · Minimum U4')
    expect(loc('#tokens .flag')).to_have_count(3)
    loc('#stage').select_option('4')
    expect(loc('#summary')).to_have_text('Within ceiling · Minimum U4')
    loc('#editor').fill('I work')
    loc('#tokens button').last.tap()
    expect(loc('#detail')).to_contain_text('Verb / Entity')
    loc('#editor').fill('work')
    expect(loc('#detail')).to_contain_text('ambiguous')
    loc('#editor').fill('<img src=x> 🙂')
    expect(loc('img')).to_have_count(0)
    loc('#clear').tap()
    expect(loc('#editor')).to_have_value('')
    loc('#only').check()
    expect(loc('#total')).to_have_text('4 / 512')
    loc('#query').fill('RV-001')
    loc('#results button').tap()
    expect(loc('#editor')).to_have_value('be')
    for n in [1,2,4,8,16,32,64,128,256,512]:
        loc('#stage').select_option(str(n))
        expect(loc('#summary')).to_have_text('Within ceiling · Minimum U1')
    loc('#theme').tap()
    expect(loc('body')).to_have_class('dark')
    loc('summary').tap()
    expect(loc('#legend span')).to_have_count(12)
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.reload()
    expect(loc('#total')).to_have_text('512 / 512')
    assert not failures, failures
    context.close()


with TemporaryDirectory() as folder, sync_playwright() as pw:
    file = Path(folder) / 'workbench.html'
    file.write_text(build(fixture()), encoding='utf-8')
    for engine, width, height in [(pw.chromium,393,851),(pw.webkit,375,812)]:
        browser = engine.launch()
        check(browser,file.as_uri(),width,height)
        browser.close()
        print(engine.name,width,height,'offline touch acceptance passed')
