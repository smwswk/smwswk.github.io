from html.parser import HTMLParser
import json
from pathlib import Path
import unittest
from urllib.parse import urljoin, urlsplit, unquote
from xml.etree import ElementTree


ROOT = Path(__file__).resolve().parents[1]
HOME = ROOT / "index.html"
CSS = ROOT / "studio/studio.css"
HOST = "https://ai-xiaomin.onrender.com"


class Links(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.links = []
        self.anchors = []
        self.headings = 0
        self.feed(path.read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if "id" in attrs:
            self.anchors.append(attrs["id"])
        if tag == "h1":
            self.headings += 1
        for key in ("href", "src"):
            if key in attrs:
                self.links.append(attrs[key])
        if "srcset" in attrs:
            self.links.extend(part.split()[0] for part in attrs["srcset"].split(","))


class HomepagePlainLanguageTest(unittest.TestCase):
    def test_homepage_routes_public_workbench_sections(self):
        html = HOME.read_text()
        for path in ("/projects/", "/creator/", "/video/", "/podcast/", "/field/",
                     "/tools/", "/about/", "/skill-store/", "/ai-diagnostic/"):
            self.assertIn('href="' + path, html)
        for word in ("自动化自测", "接触印相", "Agent Skills", "摄影", "工具和 Skill", "关于"):
            self.assertIn(word, html)

    def test_homepage_removes_professional_section_jargon(self):
        html = HOME.read_text()
        for old in ("AI 自动化咨询<br><em>与系统交付</em>", "按业务场景组织的交付模块",
                    "能力边界", "AI / Podcast / Creation / Gear", "近期更新"):
            self.assertNotIn(old, html)

    def test_homepage_uses_public_brand(self):
        html = HOME.read_text()
        self.assertIn("<title>小明工作台 · 搞艺术的小明</title>", html)
        self.assertIn('<meta name="description" content="搞艺术的小明。', html)
        self.assertIn("© 2026 搞艺术的小明", html)
        self.assertNotIn("复制微信", html)
        self.assertIn('class="home-page workbench-home"', html)
        self.assertIn('id="folio"', html)

    def test_homepage_has_current_tool_links(self):
        archive = (ROOT / "tools/index.html").read_text().split('id="archive"')[1].split("</details>")[0]
        old = ["/mac-scroll-switcher/", "/display-switch/", "/movie-recommender/",
               "/voice-memos-organizer/", "/quota-footer-skill/"]
        for path in old:
            self.assertIn(path, archive)
            self.assertNotIn(path, HOME.read_text())
        for route in (HOME, ROOT / "tools/index.html"):
            html = route.read_text()
            self.assertEqual(html.count('class="tool-card'), 5)
            for name in ("motion", "podcast", "shorts", "photobook", "desk"):
                self.assertIn(f'class="tool-card case-link" href="/tools/{name}/"', html)
            self.assertIn('/skill-store/', html)

    def test_photo_sync_keeps_editorial_pages(self):
        self.assertEqual(HOME.read_bytes(), (ROOT / "themes/hyde/layouts/index.html").read_bytes())
        template = (ROOT / "layouts/_default/photo.html").read_text()
        for text in ("hugo.Data.photos", "data-photo", "/studio/studio.js", "$p.web"):
            self.assertIn(text, template)

    def test_layout_has_a_small_screen_navigation_and_reduced_motion(self):
        css = CSS.read_text()
        for rule in (".burger", ".slides", ".gallery", ".tool-card", ".hero", "prefers-reduced-motion"):
            self.assertIn(rule, css)
        self.assertNotIn("user-scalable=no", HOME.read_text())

    def test_published_pages_search_images_and_fragments_resolve(self):
        paths = [url.text.removeprefix(HOST) for url in ElementTree.parse(ROOT / "sitemap.xml").findall(".//{*}loc")]
        pages = {p: Links(ROOT / p.strip("/") / "index.html") for p in paths}
        items = json.loads((ROOT / "studio/index-data.js").read_text().split(" = ", 1)[1].strip().rstrip(";"))
        pages["/"].links.extend(row[2] for row in items)
        for route, page in pages.items():
            self.assertEqual(1, page.headings, route)
            self.assertEqual(len(set(page.anchors)), len(page.anchors), route)
            for link in page.links:
                url = urlsplit(urljoin(route, link))
                if url.netloc:
                    continue
                dest = ROOT / unquote(url.path).lstrip("/")
                if url.path.endswith("/"):
                    dest = dest / "index.html"
                self.assertTrue(dest.is_file(), (route, link))
                if url.fragment:
                    self.assertIn(url.fragment, pages[url.path].anchors, (route, link))

    def test_exhibit_and_lesson_sequences_are_intact(self):
        for name, count in (("surface", 18), ("2077", 45), ("light", 9)):
            self.assertEqual((ROOT / "creator" / name / "index.html").read_text().count("data-photo"), count)
        self.assertEqual((ROOT / "lit-visual/dalie/index.html").read_text().count("data-photo"), 48)
        self.assertIn("escapeAnswer(val)", (ROOT / "ai-diagnostic/index.html").read_text())


if __name__ == "__main__":
    unittest.main()
