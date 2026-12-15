"""Test public walkthroughs independently of the author's private production files."""
from pathlib import Path
import unittest
import json
import re

ROOT = Path(__file__).resolve().parents[1]
class CaseStudyTests(unittest.TestCase):
    def test_search_and_case_panels(self):
        index = (ROOT / 'studio/index-data.js').read_text().split(' = ', 1)[1]
        routes = {r[2] for r in json.loads(index.strip().rstrip(';'))}
        for slug, total in {'motion': 4, 'podcast': 6, 'shorts': 3, 'photobook': 2, 'desk': 4}.items():
            route = f'/tools/{slug}/'
            self.assertIn(route, routes)
            source = (ROOT / route.strip('/') / 'index.html').read_text()
            buttons = re.findall(r'aria-controls="(record-\d+)"', source)
            ids = re.findall(r'<article id="(record-\d+)">', source)
            self.assertEqual(len(set(ids)), total)
            self.assertEqual(buttons, ids)
            self.assertEqual(source.count('aria-pressed="true"'), 1)
            self.assertIn('id="results"', source)
            self.assertNotIn('/Users/', source)

    def test_graphs_match_the_public_records(self):
        def panels(slug):
            source = (ROOT / 'tools' / slug / 'index.html').read_text()
            return re.findall(r'<article id="record-\d+">(.*?)</article>', source, re.S)
        for item in panels('motion'):
            durations = re.findall(r'style="flex:(\d+)"',item)
            self.assertEqual(len(durations),91)
            self.assertEqual(sum(map(int,durations)),43884)
            self.assertEqual(item.count('class="hit"'),1)
        for item,pages,photos in zip(panels('photobook'),[48,72],[55,47]):
            layout = re.findall(r'class="leaf(\d)"',item)
            self.assertEqual(len(layout),pages)
            self.assertEqual(sum(map(int,layout)),photos)
        weekly=[p.count('class="on"') for p in panels('desk')]
        self.assertEqual(weekly,[12,11,15,15])
        self.assertEqual(sum(weekly),53)
