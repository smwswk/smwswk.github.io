"""The public edition is deliberately smaller than the creator's working setup."""
import json
from pathlib import Path
import re
import unittest
from xml.etree import ElementTree
from zipfile import ZipFile


ROOT = Path(__file__).resolve().parents[1]
STORE = ROOT / "skill-store"
PACKAGES = STORE / "downloads"
HTML = (STORE / "index.html").read_text()
ITEMS = re.findall(r'<details class="recipe" id="(xm-[a-z0-9-]+)"', HTML)


class PublicCreatorSkills(unittest.TestCase):
    def test_catalog_search_links_and_standalone_downloads_agree(self):
        self.assertEqual(len(ITEMS), 24)
        self.assertEqual(len(set(ITEMS)), len(ITEMS))
        index = (ROOT / "studio/index-data.js").read_text().split(" = ", 1)[1]
        urls = {item[2] for item in json.loads(index.strip().rstrip(";"))}
        with ZipFile(PACKAGES / "xiaoming-creator-skills-20261215.zip") as batch:
            self.assertIsNone(batch.testzip())
            self.assertEqual(set(batch.namelist()), {"README.md", *(s + "/SKILL.md" for s in ITEMS)})
            for name in ITEMS:
                self.assertIn("/skill-store/#" + name, urls)
                self.assertIn(f'href="/skill-store/downloads/{name}.zip"', HTML)
                entry = name + "/SKILL.md"
                with ZipFile(PACKAGES / (name + ".zip")) as single:
                    self.assertEqual(single.namelist(), [entry])
                    self.assertEqual(single.read(entry), batch.read(entry))
                self.assertTrue(batch.read(entry).decode().startswith("---\nname: " + name + "\ndescription: "))

    def test_reader_package_is_self_contained(self):
        with ZipFile(PACKAGES / "quantum-speed-reading-20261215.zip") as z:
            self.assertIsNone(z.testzip())
            items = {name.removeprefix("quantum-speed-reading/") for name in z.namelist()}
            self.assertEqual(items, {
                "SKILL.md", "INSTALL.md", "agents/openai.yaml", "examples/reader.json",
                "scripts/asr_benchmark.py", "scripts/transcribe_global.py", "scripts/reader.py",
                "scripts/validate_skill.py", "assets/reader.html", "assets/reader.css",
                "tests/test_reader.py", "references/reader.md",
            })
            for path in z.namelist():
                self.assertTrue(path.startswith("quantum-speed-reading/"))
                self.assertFalse(path.startswith("/"))
                self.assertNotIn("..", Path(path).parts)
            data = json.loads(z.read("quantum-speed-reading/examples/reader.json"))
            self.assertEqual(data["groups"][0]["items"][0]["url"], "https://example.org/")

    def test_no_local_material_in_new_downloads(self):
        for path in list(PACKAGES.glob("xm-*.zip")) + list(PACKAGES.glob("*-20261215.zip")):
            with ZipFile(path) as package:
                for member in package.namelist():
                    content = package.read(member).decode("utf-8")
                    for private in ("/Users/", "file://", "/.codex/sessions/", ".agents/skills/",
                                    "xiaoming-agent-skills", "mailto:", "BEGIN PRIVATE KEY"):
                        self.assertNotIn(private, content, (path.name, member))


class Identity(unittest.TestCase):
    def test_header_footer_and_tab_icon_use_the_same_ming_glyph(self):
        icon = (ROOT / "studio/mark.svg").read_text()
        stable_paths = re.findall(r"<path [^>]+/>", icon)
        self.assertEqual(len(stable_paths), 3)
        self.assertNotIn("<circle", icon)
        sitemap = ElementTree.parse(ROOT / "sitemap.xml")
        pages = [ROOT / "404.html", ROOT / "layouts/_default/photo.html", ROOT / "themes/hyde/layouts/index.html"]
        for loc in sitemap.findall(".//{*}loc"):
            pages.append(ROOT / loc.text.removeprefix("https://ai-xiaomin.onrender.com").strip("/") / "index.html")
        for page in pages:
            html = page.read_text()
            self.assertIn('/studio/mark.svg?v=ming1', html, page)
            logos = re.findall(r'<a class="brand"[^>]*>(<svg.*?</svg>)', html)
            self.assertEqual(len(logos), 2, page)
            for mark in logos:
                self.assertNotIn("<circle", mark, page)
                self.assertEqual(re.findall(r"<path [^>]+/>", mark), stable_paths, page)
