"""Uses the page in Chromium, on a desk and on a phone, and asks axe-core about it.

python bench/check_page.py [axe.min.js] [--pictures]
"""

from __future__ import annotations

import functools
import pathlib
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

from playwright.sync_api import Locator, Page, expect, sync_playwright

ROOT = pathlib.Path(__file__).resolve().parent.parent
CARD = """
  form, footer, .lead, section:not(.first), #why { display: none !important }
  body { height: 630px; overflow: hidden } header, main { max-width: none; padding: 0 60px }
  h1 { font-size: 98px; padding-top: 46px } #tape { margin-top: 42px } .t { min-width: 30px; height: 46px } #tape i { height: 46px } .first { margin-top: 22px }
"""
WIDE = """w => [...document.querySelectorAll("body *")].filter(e => e.getBoundingClientRect().right > w)
  .map(e => e.outerHTML.slice(0, 120)).slice(-3)"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *_: object) -> None:
        pass


def use(page: Page, address: str) -> None:
    answer, why = page.locator("#answer"), page.locator("#why")

    def row(name: str) -> Locator:
        return page.locator("#rows tr").filter(has=page.get_by_role("rowheader", name=name, exact=True))

    page.goto(address)
    expect(answer).to_have_text("Any password opens this account.")
    expect(row("PHP password_hash")).to_contain_text("any password is right")
    expect(row("Python bcrypt 5")).to_contain_text("refused, too long")
    page.get_by_role("button", name="a long password").click()
    expect(answer).to_contain_text("Only 72 of the")
    expect(why).to_contain_text("has to know the first 72")
    page.get_by_role("button", name="a short one with emoji").click()
    expect(answer).to_have_text("Only 72 of the 78 password bytes count.")
    expect(page.locator(".t")).to_have_count(13)
    page.get_by_role("button", name="a digest with a zero byte").click()
    expect(answer).to_contain_text("of the digest is zero")
    expect(row("Ruby bcrypt")).to_contain_text("refused, zero byte")
    page.get_by_role("button", name="a digest as base64").click()
    expect(answer).to_have_text("The whole digest counts, so the whole password does.")
    page.select_option("#first", "none")
    page.fill("#before", "<img src=x>")
    expect(answer).to_have_text("The whole password counts.")
    page.fill("#password", "")
    expect(answer).to_have_text("Type a password.")


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT / "site")))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    address = f"http://127.0.0.1:{server.server_port}/"
    axe = [a for a in sys.argv[1:] if a.endswith(".js")]
    with sync_playwright() as play:
        browser = play.chromium.launch()
        for width, height in ((1280, 900), (390, 844), (320, 640)):
            page = browser.new_context(viewport={"width": width, "height": height}, bypass_csp=bool(axe)).new_page()
            said: list[str] = []
            page.on("console", lambda m, said=said: said.append(m.text))
            page.on("pageerror", lambda e, said=said: said.append(str(e)))
            outside: list[str] = []
            page.on("request", lambda r, o=outside: None if r.url.startswith((address, "data:")) else o.append(r.url))
            use(page, address)
            page.goto("about:blank")
            page.goto(address)
            expect(page.locator("#answer")).to_contain_text("Any password")
            for text in (None, "w" * 900, "x"):
                if text:
                    page.fill("#before", text)
                wide = page.evaluate(WIDE, width)
                assert page.evaluate("document.documentElement.scrollWidth") <= width, f"wider than {width}: {wide}"
                if axe:
                    page.evaluate(pathlib.Path(axe[0]).read_text("utf-8"))
                    found = page.evaluate("axe.run().then(r => r.violations.map(v => [v.id, v.nodes[0].html]))")
                    assert not found, found
            assert not said, said
            assert not outside, outside
            print(f"{width} x {height}: fine")
        if "--pictures" in sys.argv:
            card = browser.new_context(viewport={"width": 1200, "height": 630}, bypass_csp=True).new_page()
            card.goto(address)
            expect(card.locator("#answer")).to_contain_text("Any")
            card.add_style_tag(content=CARD)
            card.evaluate("document.fonts.ready")
            card.screenshot(path=str(ROOT / "site" / "card.png"))
            demo = browser.new_page(viewport={"width": 1280, "height": 1000})
            demo.goto(address)
            expect(demo.locator("#answer")).to_contain_text("Any")
            demo.evaluate("document.fonts.ready")
            demo.screenshot(path=str(ROOT / "docs" / "demo.png"))
        browser.close()


if __name__ == "__main__":
    main()
