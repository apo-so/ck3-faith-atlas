"""Optional checks for the actual offline HTML using Playwright."""

import argparse
import json
from pathlib import Path

from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
CFG = json.loads((ROOT / "atlas.json").read_text(encoding="utf-8"))


def open_at(page, address):
    page.goto(address, wait_until="load", timeout=45000)
    page.wait_for_selector('html[data-opened="yes"]', state="attached", timeout=15000)
    expect(page.locator("#opening")).to_have_count(0)
    if page.evaluate("document.documentElement.scrollWidth > innerWidth + 2"):
        raise AssertionError("Unexpected horizontal page overflow")


def run(page, uri, desktop):
    open_at(page, uri)
    if desktop:
        page.locator("[data-tab=T]").first.click()
        el = page.locator('#list a[href="#T/tenet_communion"]')
        el.click()
        page.mouse.move(1, 1)
        el.hover()
        expect(page.locator('.ckTip[data-for="T/tenet_communion"]').first).to_contain_text("共融圣事")
        page.mouse.move(1, 1)
        page.keyboard.press("Escape")
    open_at(page, uri + "#T/tenet_communion")
    page.locator(".stock [data-pro=level][value=IV]").click()
    expect(page.locator(".stock .total").first).to_contain_text("+8")
    page.locator(".stock input[value=alcohol_forbidden]").check()
    expect(page.locator(".stock")).to_contain_text("当前已禁酒")
    expect(page.locator(".stock .total")).to_have_count(0)
    open_at(page, uri + "#T/tenet_pacifism")
    page.locator('[data-peace-day="729"]').click()
    expect(page.locator("[data-peace-result]")).to_contain_text("还差")
    page.locator('[data-peace-day="730"]').click()
    expect(page.locator("[data-peace-result]")).to_contain_text("+1")
    page.locator("#detail [data-special=pacifism]").click()
    expect(page.frame_locator("#inside iframe").locator("#content .hero h2")).to_have_text("和平主义")


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("html", nargs="?", type=Path, default=ROOT / "dist" / CFG["file"])
    parser.add_argument("--channel", default="chrome", help="chrome, msedge or chromium")
    args = parser.parse_args()
    uri = args.html.resolve().as_uri()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel=args.channel, headless=True)
        for w, h in [(1440, 1000), (390, 844)]:
            issues = []
            page = browser.new_page(viewport={"width": w, "height": h}, offline=True)
            page.set_default_timeout(9000)
            page.on("pageerror", lambda error: issues.append(str(error)))
            page.on(
                "console", lambda msg: issues.append(msg.text[:220]) if msg.type == "error" else None
            )
            page.on(
                "request",
                lambda req: issues.append(req.url[:180])
                if req.url.startswith(("http:", "https:"))
                or (req.url.startswith("file:") and req.resource_type != "document")
                else None,
            )
            run(page, uri, w > 800)
            expect(page.locator(".rawphoto, .galleryLink")).to_have_count(0)
            if issues:
                raise AssertionError(issues[:5])
            print(f"OK {w}x{h} offline")
            page.close()
        browser.close()


if __name__ == "__main__":
    main()
