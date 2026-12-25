"""بطاقة الموظف وتسليمه: ما يخصّ دوره ومرحلته ومشروعه وحدها، ولا تسليم بلا ملف وقرار وخطوة تالية."""
import json, unittest
from tools import card
from tests.test_lab import Base


class Card(Base):
    def setUp(self):
        super().setUp(); P = 'studio-state/demo/'
        know = [dict(id=i, kind=k, title=t, text=x, status='live') for i, k, t, x in (('identity-name', 'identity', 'اسم العلامة', 'ديمو'), ('identity-dialect', 'identity', 'اللهجة', 'خليجية بيضاء'), ('audience-main', 'audience', 'الجمهور الأساسي', 'أصحاب المقاهي'), ('identity-logo', 'identity', 'ملف الشعار', 'demo.png'), ('limit-price', 'limit', 'لا سعر', 'لا يُذكر'))]
        self.put(P + 'knowledge.json', json.dumps(dict(entries=know), ensure_ascii=False)); self.put(P + 'MEMORY.md', '- **عربي فقط** قرار المالك')
        rows = [dict(id='short', at='2026-12-20', words='طويلة', rule='المقدمة جملة واحدة قصيرة', stage='text', times=2, scope='المشروع', guard=None, project='demo'), dict(id='cuts', at='2026-12-20', words='x', rule='المونتاج أبطأ', stage='edit', times=1, scope='المشروع', guard=None, project='demo'), dict(id='boss', at='2026-12-20', words='x', rule='للمدير وحده', times=3, scope='المشروع', guard=None, project='demo')]
        self.put(P + 'feedback.json', json.dumps(dict(version=1, rows=rows), ensure_ascii=False)); self.put('.studio-local/projects/demo/videos/film/edit/creative.json', '{}')

    def test_the_writer_gets_the_audience_the_dialect_and_the_correction_that_is_his(self):
        """مثال المالك: كاتب لنوميا يحتاج الجمهور واللهجة وتصحيحي عن طول المقدمة."""
        t = card.card('demo', 'writer', 'نصّ فيلم'); [self.assertIn(x, t) for x in ('نصّ فيلم', 'أصحاب المقاهي', 'خليجية بيضاء', 'المقدمة جملة واحدة قصيرة', 'لا سعر', 'عربي فقط')]; [self.assertNotIn(x, t) for x in ('المونتاج أبطأ', 'للمدير وحده', 'demo.png')]; self.assertLess(len(t), 3500)

    def test_the_editor_gets_the_files_and_what_was_handed_over(self):
        t = card.card('demo', 'editor', 'ركّب', 'film'); self.assertIn('film/edit/creative.json', t); self.assertIn('المونتاج أبطأ', t); self.assertNotIn('المقدمة جملة', t); self.assertNotIn('أصحاب المقاهي', t)
        f = '.studio-local/projects/demo/videos/film/raw/s1.png'; self.put(f, 'x'); row = card.handoff('demo', 'film', 'scene', 'maker', [f], 'المشهد الأول معتمد', 'ركّب من s1', ['q-1']); self.assertEqual(len(row['out'][0]['sha']), 16)
        t = card.card('demo', 'editor', 'ركّب', 'film'); [self.assertIn(x, t) for x in ('المشهد الأول معتمد', 'ركّب من s1', 'raw/s1.png', 'ينتظر: q-1')]; self.assertEqual(card.last('demo', 'film')['stage'], 'scene'); self.assertIsNone(card.last('demo', 'other'))

    def test_a_handoff_nobody_can_continue_from_is_refused(self):
        ok = dict(project='demo', work='film', stage='scene', by='maker', out=['.studio-local/projects/demo/videos/film/edit/creative.json'], decision='د', nxt='ن')
        for bad in (dict(out=['ghost.png']), dict(out=[]), dict(decision=' '), dict(nxt=''), dict(by=''), dict(stage='x')):
            with self.assertRaises(ValueError): card.handoff(**{**ok, **bad})
        for bad in (dict(role='boss', task='x'), dict(role='writer', task=' ')):
            with self.assertRaises(ValueError): card.card('demo', **bad)
        with self.assertRaises(ValueError): card.card('ghost', 'writer', 'x')


if __name__ == '__main__': unittest.main()
