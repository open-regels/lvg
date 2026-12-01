"""Renders each screen of reference.html to a PNG in this folder (2x, for sharp review).

Usage: python3 render-png.py  (needs Playwright for Python and a Chromium or Chrome).
"""
import pathlib
import sys

from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
CHROME = sys.argv[1] if len(sys.argv) > 1 else None

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=CHROME) if CHROME else p.chromium.launch()
    page = browser.new_page(viewport={"width": 1500, "height": 1000}, device_scale_factor=2)
    page.goto((HERE / "reference.html").as_uri())
    for scherm in page.query_selector_all("section.scherm[id]"):
        naam = scherm.get_attribute("id")
        scherm.screenshot(path=str(HERE / f"{naam}.png"))
        print(naam)
    browser.close()
