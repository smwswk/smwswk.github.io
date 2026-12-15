from pathlib import Path
import runpy
import unittest


ROOT = Path(__file__).resolve().parents[1]


class DeliveryTemplates(unittest.TestCase):
    def test_inline_code_is_current_on_every_responsive_page(self):
        sync = runpy.run_path(str(ROOT / "scripts/sync_image_delivery.py"))
        inline = sync["inline"]()
        for page in sync["pages"]():
            html = page.read_text()
            self.assertEqual(html, sync["update"](html, inline), page)
            if "srcset=" in html:
                self.assertEqual(html.count(inline), 1, page)
                self.assertLess(html.index(inline), html.index('rel="stylesheet"'), page)
                self.assertIn("studio.js?v=20261215c", html, page)

    def test_pending_video_stills_cannot_expand_their_columns(self):
        css = (ROOT / "studio/studio.css").read_text()
        for selector in (".pair", ".paired-stills"):
            self.assertIn(selector + "{display:grid;grid-template-columns:repeat(2,minmax(0,1fr))", css)
