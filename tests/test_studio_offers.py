"""Public pages are inquiry-only. Keep customer work and paid materials private."""
from pathlib import Path
import json
import re
import unittest
from xml.etree import ElementTree

ROOT = Path(__file__).resolve().parents[1]

def page(path):
    return (ROOT / path.strip("/") / "index.html").read_text(encoding="utf-8")

class StudioOffers(unittest.TestCase):
    def test_preserve_selected_work_and_lower_priority_of_former_tours(self):
        home = page("/")
        self.assertEqual(home, page("themes/hyde/layouts"))
        self.assertEqual(home.count('<a class="piece '), 6)
        for item in ["radioart", "aidrawing", "edition", "wafer", "proof"]:
            self.assertIn('class="' + item + '"', home)
        self.assertIn('class="piece ai" href="/residency/"', home)
        self.assertNotIn("带人看一座城", home)
        self.assertIn('id="city"', page('field'))
        self.assertIn("摄影与人生选择", page('about'))
        self.assertNotIn("自然滚动开关", home)

    def test_orders_are_drafted_locally_and_do_not_take_payment(self):
        sales = page("shop")
        self.assertIn("¥199", sales)
        self.assertIn("人工发送", sales)
        self.assertNotIn("<form", sales)
        self.assertIn("核实到账", sales)
        js = (ROOT / "studio/offer.js").read_text()
        self.assertIn("clipboard.writeText", js)
        self.assertIn("draft.setSelectionRange", js)
        for item in ["fetch(", "XMLHttpRequest","sendBeacon", "localStorage","/api/orders","merchant-qr","podcast-ai-studio-kit-v1.0.0.zip"]:
            self.assertNotIn(item, js + sales + page("residency"))
        for route in ["/", "/tools/", "/skill-store/"]:
            self.assertIn('href="/shop/"', page(route))
        self.assertEqual(page("skill-store").count("<h3>怎么检查</h3>"), 24)

    def test_residency_materials_and_discovery(self):
        html = page("residency")
        for key in ["17 位老师","300 条教材记录","虚构样本","建议方案","换题验收","/residency/brief.pdf"]:
            self.assertIn(key, html)
        self.assertTrue((ROOT / "residency/brief.pdf").read_bytes().startswith(b"%PDF-"))
        routes = {element.text.split(".com", 1)[1] for element in ElementTree.parse(ROOT / "sitemap.xml").findall(".//{*}loc")}
        idx = (ROOT / "studio/index-data.js").read_text().split(" = ", 1)[1]
        search = {item[2] for item in json.loads(idx.strip().rstrip(";"))}
        for route in ("/shop/", "/residency/"):
            self.assertIn(route, routes & search)
        for route in routes:
            html = page(route)
            self.assertRegex(html, r'https://www.douyin.com/user/MS4w[A-Za-z0-9_-]{40,}"')
            self.assertIn("https://www.youtube.com/channel/UCC6olgibNJxA1oxG2FlO2CQ", html)
            self.assertNotIn("/user/self", html)
