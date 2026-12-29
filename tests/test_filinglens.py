import io
import json
from pathlib import Path
import unittest
from openpyxl import load_workbook
from filinglens import build, extract, METRICS


class AnnualReview(unittest.TestCase):
    def setUp(self):
        self.data = json.loads((Path(__file__).resolve().parents[1]/'example.json').read_text())
        self.g = self.data['facts']['us-gaap']
        self.rev = self.g[METRICS['Revenue'][0]]['units']['USD']

    def test_round_trip(self):
        buf = io.BytesIO()
        build(self.data).save(buf)
        wb = load_workbook(buf)
        self.assertEqual(wb['Sources'].max_row,31)
        m = wb['Annual']
        self.assertEqual(m['D18'].value,18)
        self.assertAlmostEqual(m['D19'].value,21/123)
        self.assertAlmostEqual(m['D20'].value,15/123)
        self.assertAlmostEqual(m['D21'].value,65/33)

    def test_amendment(self):
        self.rev.append(dict(self.rev[-1], form='10-K/A', filed='2026-03-01', val=9000000))
        self.assertEqual(build(self.data).active['D5'].value,9)

    def test_quarter_excluded(self):
        self.rev.append(dict(self.rev[-1], start='2025-10-01', filed='2026-03-01', val=4))
        self.assertEqual(build(self.data).active['D5'].value,123)

    def test_missing(self):
        del self.g['PaymentsToAcquirePropertyPlantAndEquipment']
        self.assertIsNone(build(self.data).active['D18'].value)

    def test_zero(self):
        self.rev[-1]['val']=0
        self.assertIsNone(build(self.data).active['D19'].value)

    def test_no_supported_facts(self):
        with self.assertRaises(ValueError):
            extract({'facts':{'us-gaap':{}}})

    def test_name_is_text(self):
        self.data['entityName']='=1+1'
        self.assertEqual(build(self.data).active['A2'].data_type,'s')
