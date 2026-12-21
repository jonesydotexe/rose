"""Offline browser checks for ROSE-AR-001 through 005. Run from repository root."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

import runpy
assert runpy.run_path("ROSE-AR-005.py")["refreshed"]() == Path("ROSE-AR-005.html").read_text()

with sync_playwright() as pw:
    for name in os.getenv("ENGINES", "chromium webkit").split():
        engine = getattr(pw, name)
        browser = engine.launch(executable_path=os.getenv("AR_BROWSER"))
        for width, height in [(393, 851), (320, 640), (851, 393)]:
            page = browser.new_page(viewport=dict(width=width, height=height),
                                    has_touch=True, is_mobile=True, offline=True)
            page.set_default_timeout(3500)
            errors = []
            page.on("pageerror", lambda e: errors.append(str(e)))
            get = page.locator
            fits = "document.documentElement.scrollWidth <= innerWidth"
            page.goto(Path("ROSE-AR-Alphabet.html").resolve().as_uri())
            assert get("button.line").count() == 28 and get("main i").count() == 12
            assert page.evaluate(fits)
            get("button.line").first.tap()
            get("#prev").tap()
            assert "28 / 28" in get("dialog h2").inner_text()
            get("#next").tap()
            get("#closeBtn").tap()
            page.goto(Path("ROSE-AR-002.html").resolve().as_uri())
            assert get("article").count() == 16
            assert get("#prev").is_disabled()
            for i in range(16):
                assert get(".active section").count() == 4
                assert f"S{i+1:02}" in get(".active header").inner_text()
                assert page.evaluate(fits), (width, i)
                if i < 15:
                    get("#next").tap()
            assert get("#next").is_disabled()
            get("#prev").tap()
            get("select").select_option("1")
            assert "S02" in get(".active header").inner_text()
            page.evaluate("window.print=()=>window.mode=document.body.className")
            get("#all").tap()
            assert page.evaluate("window.mode") == "all"
            get("#print").tap()
            assert page.evaluate("window.mode") == ""
            assert not errors, errors
            page.goto(Path("ROSE-AR-003.html").resolve().as_uri())
            assert page.evaluate(fits)
            assert page.evaluate("entries.map(e=>e.word)") == [
                "أَنَا","أَنْتَ","أَنْتِ","هُوَ","هِيَ","كَتَبَ","قَرَأَ","كِتَاب"]
            assert page.evaluate("forms.map(f=>f.word)") == (
                "أَكْتُبُ تَكْتُبُ تَكْتُبِينَ يَكْتُبُ تَكْتُبُ "
                "كَتَبْتُ كَتَبْتَ كَتَبْتِ كَتَبَ كَتَبَتْ "
                "أَقْرَأُ تَقْرَأُ تَقْرَئِينَ يَقْرَأُ تَقْرَأُ "
                "قَرَأْتُ قَرَأْتَ قَرَأْتِ قَرَأَ قَرَأَتْ").split()
            assert page.evaluate("""() => {
              const ids = rows => rows.map(x=>x.id).join(',')
              return ids(family('ك ت ب'))==='AR-L006,AR-L008'
                && ids(family('ق ر ء'))==='AR-L007'
                && ids(lookup('أنت','bare'))==='AR-L002,AR-L003'
                && ids(lookup('أَنْتِ'))==='AR-L003'
                && ids(lookup('أنتَ','guided'))==='AR-L002'
                && !lookup('انت','bare').length && !lookup('أنتُ','guided').length
                && analyse('تَكْتُبُ').matches.length===2
                && analyse('تَكْتُبُ','AR-L002').matches[0].person===2
                && analyse('تَكْتُبُ','AR-L005').matches[0].person===3
                && analyse('تَكْتُبُ','AR-L003').conflict
                && analyse('تَكْتُبِينَ','AR-L003').matches.length===1
                && analyse('تقرأ',null,'bare').matches.length===2
            }"""
            )
            tabs = get('nav button')
            tabs.nth(1).tap()
            assert get('#words .entry').count() == 8 and page.evaluate(fits)
            tabs.nth(3).tap()
            assert get('.family').count() == 2 and page.evaluate(fits)
            get('[data-id="AR-L007"]').tap()
            assert 'تَقْرَئِينَ' in get('#forms').inner_text()
            get('#tense').select_option('past')
            assert 'قَرَأْتِ' in get('#forms').inner_text()
            get('#verb').select_option('AR-L006')
            assert 'كَتَبْتُ' in get('#forms').inner_text() and page.evaluate(fits)
            tabs.first.tap()
            for n in range(16):
                assert page.evaluate("new Set(deck[index].choices).size") == 4
                correct = page.evaluate("deck[index].choices.indexOf(deck[index].key)")
                get('#answers button').nth(correct if n else (correct+1)%4).tap()
                assert get('#answers button:disabled').count() == 4
                assert get('#answers .good').count() == 1 and page.evaluate(fits)
                assert page.evaluate("points") == n
                get('#advance').tap()
            assert '15 of 16' in get('#task').inner_text()
            get('#reset').tap()
            assert get('progress').evaluate('el=>el.value') == 0
            assert not errors, errors
            page.goto(Path('ROSE-AR-004.html').resolve().as_uri())
            assert page.evaluate(fits)
            assert page.evaluate("""() => entries.length===32 &&
              new Set(entries.map(e=>e.id)).size===32 &&
              nouns.length===21 && adjectives.length===4 &&
              entries.filter(e=>e.root==='ك ت ب').length===5 &&
              definite('شَمْس')==='اَلشَّمْسُ'.normalize('NFC') &&
              definite('قَمَر')==='اَلْقَمَرُ' &&
              pair(entries[16],entries[31]).predicate==='جَمِيلَةٌ' &&
              nouns.every(n=>adjectives.every(a=>{
                const p=pair(n,a)
                return new Set([p.subject,p.modifier,p.wrong,p.predicate,n.word+'ٌ']).size===5
              }))""")
            tabs.nth(1).tap()
            for stage in [8,16,32]:
                get('#stage').select_option('U'+str(stage))
                assert get('#list .entry').count()==stage and page.evaluate(fits)
            get('#list button').first.tap()
            assert get('#families').is_visible() and page.evaluate(fits)
            tabs.nth(2).tap()
            get('#noun').select_option('sun')
            get('#adj').select_option('beautiful')
            assert 'Sun letter' in get('#contrast').inner_text() and page.evaluate(fits)
            get('#try').tap()
            assert get('#meaning').inner_text()=='The sun is beautiful.'
            def tile(word):
                get('#tiles button').filter(has_text=word).first.tap()
            import re
            def choose(word):
                tile(re.compile('^'+re.escape(word)+'$'))
            for i in range(12):
                p=page.evaluate('pair(...round[index])')
                choose(p['subject'])
                if i==0:
                    choose(p['modifier'])
                    get('#check').tap()
                    assert 'article' in get('#result').inner_text()
                    get('#undo').tap()
                choose(p['predicate'])
                get('#check').tap()
                assert get('#check').is_disabled() and page.evaluate(fits)
                if i<11:
                    get('#next').tap()
            assert '11/12' in get('#result').inner_text()
            get('#start').tap()
            assert get('progress').evaluate('el=>el.value')==0
            assert not errors, errors
            page.goto(Path('ROSE-AR-005.html').resolve().as_uri())
            page.wait_for_selector('#reveal:enabled')
            assert page.evaluate(fits)
            assert page.evaluate('new Set(cards.map(c=>c.id)).size') == 108
            assert page.evaluate('intervals') == [1,3,7,14,30,60,120]
            assert get('#save').inner_text() == 'Saved locally'
            get('#reveal').tap()
            assert get('#model').inner_text() == 'أَنَا'
            get('#known').tap()
            assert page.evaluate("progress['AR-L001'].due===localDay(1)")
            page.reload()
            page.wait_for_selector('#reveal:enabled')
            assert page.evaluate("current.id==='AR-L002' && progress['AR-L001'].step===1")
            nav = get('nav button')
            for i,deck_name in enumerate(['letters','sheets','verbs','sentences']):
                get('#deck').select_option(deck_name)
                get('#reveal').tap()
                get('#study').tap()
                assert get('iframe').nth(i).is_visible()
                assert page.frames[i+1].evaluate(fits)
                if i==0:
                    page.frames[1].locator('#closeBtn').tap()
                nav.first.tap()
            nav.nth(2).tap()
            page.frames[2].locator('#next').tap()
            nav.nth(3).tap()
            u8 = page.frames[3]
            u8.locator('nav button').first.tap()
            incorrect = u8.evaluate("deck[index].choices.findIndex(c=>c!==deck[index].key)")
            u8.locator('#answers button').nth(incorrect).tap()
            nav.first.tap()
            assert page.evaluate("current.model") == u8.evaluate("deck[index].prompt")
            assert '1 due' in get('#counts').inner_text()
            get('#reveal').tap()
            get('#again').tap()
            nav.nth(2).tap()
            assert 'S02' in page.frames[2].locator('.active header').inner_text()
            nav.nth(4).tap()
            u32 = page.frames[4]
            u32.locator('nav button').first.tap()
            u32.locator('#tiles button').filter(has_text='لْكِتَابُ').tap()
            u32.locator('#tiles button').filter(has_text='لْجَدِيدُ').tap()
            u32.locator('#check').tap()
            nav.first.tap()
            assert page.evaluate("current.id") == 'pair-8-31'
            assert page.evaluate("""() => {
              const original=localDay
              let delta=0
              localDay=(n=0)=>original(delta+n)
              for(const days of [1,3,7,14,30,60,120,120]){
                document.querySelector('#reveal').click()
                grade(true)
                if(progress['pair-8-31'].due!==localDay(days))return false
                delta+=days
                document.querySelector('#deck').value='sentences'
                review()
              }
              document.querySelector('#reveal').click()
              grade(false)
              return progress['pair-8-31'].step===0 && progress['pair-8-31'].due===localDay(1)
            }""")
            page.evaluate("localStorage.setItem(key,'broken')")
            page.reload()
            page.wait_for_selector('#reveal:enabled')
            assert get('#save').inner_text() == 'Session only'
            get('#reveal').tap()
            get('#again').tap()
            assert page.evaluate("localStorage.getItem(key)") == 'broken'
            assert not errors, errors
            print(name, width, height, "passed", flush=True)
            page.close()
        browser.close()
