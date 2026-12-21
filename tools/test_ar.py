"""Offline browser checks for ROSE-AR-001 and 002. Run from repository root."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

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
            print(name, width, height, "passed", flush=True)
            page.close()
        browser.close()
