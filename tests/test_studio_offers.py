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
        for item in ["radioart", "aidrawing", "reader-cover", "wafer", "piece vision"]:
            self.assertIn('class="' + item + '"', home)
        self.assertIn('class="piece ai" href="/residency/"', home)
        self.assertNotIn("带人看一座城", home)
        self.assertIn('id="city"', page('field'))
        self.assertNotIn("自然滚动开关", home)

    def test_only_ai_work_is_featured(self):
        home = page('/')
        projects = page('projects')
        self.assertIn('<h1>AI 项目</h1>', projects)
        featured = re.findall(r'<a class="piece [^"]+" href="([^"]+)"', home)
        rows = re.findall(r'<a class="row" data-category="[^"]+" href="([^"]+)"', projects)
        self.assertEqual(set(featured), set(rows[:6]))
        self.assertEqual(len(rows), len(set(rows)))
        self.assertIn(f'{len(rows)} 项</span>', projects)
        for route in rows + re.findall(r'<a class="slide" href="([^"]+)"', home):
            self.assertTrue(route.startswith(('/skill-store/#xm-', '/lit-visual/', '/shop/', '/residency/', '/quantum-speed-reading/')), route)
        for html in (home, projects, page('about')):
            self.assertNotIn('2077', html)
        self.assertIn('/creator/2077/', page('creator'))

    def test_profile_uses_creator_byline_and_public_work(self):
        about = page('about')
        self.assertIn('<h1>搞艺术的小明</h1>', about)
        self.assertIn('<title>关于小明 · 小明工作台</title>', about)
        self.assertIn('property="og:title" content="关于小明 · 小明工作台"', about)
        for anchor in ('choices', 'experience', 'exhibitions'):
            self.assertIn(f'id="{anchor}"', about)
        index = (ROOT / "studio/index-data.js").read_text()
        entries = json.loads(index.split(" = ", 1)[1].strip().rstrip(";"))
        self.assertEqual([row[1] for row in entries if row[2] == '/about/'], ['搞艺术的小明'])
        for text in (about, page('/'), index):
            self.assertNotRegex(text, r'我叫|学历|非全日制|本科|专科|中专|求学|离职后|完整履历')

    def test_public_photo_credits(self):
        # Check the published copies without relying on local originals or EXIF utilities.
        names = ("B0004P0099", "B0006P0208", "B0004P0110", "B0006P0219", "B0006P0179",
                 "B0007P0045", "B0002P0679", "B0002P0624", "B0006P0189")
        for folder in ("photo/web", "photo/thumbs", "static/photo", "public/photo",
                       "static/photo/web", "static/photo/thumbs", "public/photo/web", "public/photo/thumbs"):
            for name in names:
                path = ROOT / folder / (name + ".jpg")
                with path.open("rb") as stream:
                    header = stream.read(256 * 1024)
                self.assertTrue(header.count("搞艺术的小明".encode()) >= 3, path)
                self.assertFalse(b"CreatorWorkEmail" in header, path)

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
