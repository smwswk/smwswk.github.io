"""Keep the public archive and responsive images usable without any external service."""
from html.parser import HTMLParser
from pathlib import Path
import json
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]


class Tags(HTMLParser):
    def __init__(self, file):
        super().__init__()
        self.elements = []
        self.feed((ROOT / file).read_text(encoding="utf-8"))

    def handle_starttag(self, tag, attrs):
        self.elements.append((tag, dict(attrs)))

    def find(self, tag, attr):
        return [a for name, a in self.elements if tag == name and attr in a]


class ResponsiveMedia(unittest.TestCase):
    def test_first_image_matches_preload_and_lower_cards_wait(self):
        for path in ("index.html", "themes/hyde/layouts/index.html"):
            page = Tags(path)
            preload, = page.find("link", "imagesrcset")
            hero, = page.find("img", "fetchpriority")
            self.assertEqual(hero["sizes"], preload["imagesizes"])
            self.assertEqual(hero["srcset"], preload["imagesrcset"])
            self.assertEqual(hero["fetchpriority"], "high")
            # The preload starts immediately on the selected host. The native
            # img must not also be fetched speculatively from the other one.
            self.assertEqual(hero["loading"], "lazy")
            self.assertEqual(preload["media"], "(scripting: none)")
            self.assertIn("preload.media = 'all'", (ROOT / path).read_text())
            self.assertTrue(page.find("template", "data-near"))
            for img in page.find("img", "src"):
                self.assertTrue(img["width"] and img["height"])
                self.assertTrue(img["srcset"] and img["sizes"])
                self.assertNotRegex(img["src"], r"/creator/2077/images/")
                if img is not hero:
                    self.assertEqual(img["loading"], "lazy")

    def test_each_grid_preserves_the_larger_image(self):
        for path in ("creator/2077/", "creator/surface/", "creator/light/",
                     "photo/", "creator/macondo/"):
            page = Tags(path + "index.html")
            images = page.find("img", "src")
            originals = [a["href"] for a in page.find("a", "href") if "data-photo" in a or a.get("class") == "paper"]
            self.assertTrue(images)
            self.assertEqual(len(originals), len(images), path)
            for full, img in zip(originals, images):
                self.assertNotEqual(full, img["src"])
                self.assertNotIn(full, img["srcset"])
                self.assertTrue((ROOT / full.lstrip("/")).is_file())
                self.assertGreaterEqual(len(img["srcset"].split(",")), 2)

    def test_hugo_gallery_uses_unescaped_width_descriptors(self):
        mapping = json.loads((ROOT / "data/photoSizes.json").read_text())
        self.assertTrue(mapping)
        images = Tags("photo/index.html").find("img", "src")
        self.assertTrue(set(mapping.values()).issubset({im.get("srcset") for im in images}))
        template = (ROOT / "layouts/_default/photo.html").read_text()
        self.assertIn("hugo.Data.photoSizes", template)
        self.assertNotIn("srcset=\"{{ . | safeURL", template)
        for choices in mapping.values():
            for candidate in choices.split(","):
                url, width = candidate.split()
                self.assertRegex(width, r"^\d+w$")
                self.assertTrue((ROOT / url.lstrip("/")).is_file())


class PodcastEdition(unittest.TestCase):
    def test_catalogue_and_source_episode_links_are_reciprocal(self):
        cn = Tags("podcast/index.html")
        ids = [row["id"].removeprefix("ep-") for row in cn.find("li", "id")
               if row["id"].startswith("ep-")]
        self.assertEqual(len(ids), len(set(ids)))
        self.assertGreaterEqual(len(ids), 116)
        source = "https://www.xiaoyuzhoufm.com/episode/"
        links = {a["href"] for a in cn.find("a", "href")}
        self.assertTrue(all(source + k in links for k in ids))
        self.assertIn("/podcast/en/", links)
        articles = [a["href"] for a in cn.find("a", "href") if a.get("class") == "readen"]
        self.assertEqual(len(set(articles)), 20)
        front = {a["href"] for a in Tags("podcast/en/index.html").find("a", "href")}
        self.assertTrue(front.issuperset(articles))
        excerpts = 0
        for path in articles:
            page = Tags(path.lstrip("/") + "index.html")
            urls = [a["href"] for a in page.find("a", "href")]
            target, = [u for u in urls if u.startswith("/podcast/#ep-")]
            guid = target.split("ep-")[-1]
            self.assertIn(guid, ids)
            self.assertIn(source + guid, urls)
            sections = {s["id"] for s in page.find("section", "id")}
            self.assertTrue(sections.issuperset({"essay", "references"}))
            excerpts += int(any(a["id"] == "transcript" for a in page.find("details", "id")))
        self.assertEqual(excerpts, 5)

    def test_edition_has_no_private_sources_or_audio_downloads(self):
        for path in (ROOT / "podcast").rglob("*.html"):
            text = path.read_text(encoding="utf-8")
            self.assertIsNone(re.search(r"file:/{2}|/Users/|mailto:|<audio|/sources/episodes/", text), path)


if __name__ == "__main__":
    unittest.main()
