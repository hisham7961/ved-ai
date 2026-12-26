"""عدّاد Codex: بالصيغة التي يكتبها برنامجه فعلاً (نسخة 0.180.0)، ولا يخرج منه نصّ، وكل نداء يُعدّ مرة، ولكل عمل ما صُرف عليه."""
import json, unittest
from unittest.mock import patch
import board
from tools import claude_use, codex_use as X
from tests.test_lab import Base

SECRET = 'كلام المالك السرّي'


def row(kind, payload, t): return dict(timestamp=t, ordinal=1, type=kind, payload=payload)


class Use(Base):
    def setUp(self):
        super().setUp(); p = patch.object(X, 'LOGS', self.r / 'sessions'); p.start(); self.addCleanup(p.stop); self.n = 0
    def at(self): self.n += 1; return f'2026-12-24T10:{self.n:02d}:00.000Z'
    def meta(self, key='t1', cwd=None, role='', parent=''): return row('session_meta', dict(id=key, cwd=str(cwd or self.r), **({'agent_role': role, 'parent_thread_id': parent} if parent else {})), self.at())
    def ran(self, cmd): return row('response_item', dict(type='function_call', id='fc', name='exec_command', arguments=json.dumps({'cmd': cmd}, ensure_ascii=False), call_id='c'), self.at())
    def used(self, new=100, old=600, out=50): return row('token_usage_record', dict(thread_id='t1', usage=dict(input_tokens=new + old, cached_input_tokens=old, cache_write_input_tokens=0, output_tokens=out, reasoning_output_tokens=9, total_tokens=new + old + out)), self.at())
    def count(self, five=12.5, week=40.0, last=None): return row('event_msg', dict(type='token_count', info=dict(last_token_usage=last) if last else None, rate_limits=dict(limit_id='codex', primary=dict(used_percent=five, window_minutes=300, resets_at=1798300000), secondary=dict(used_percent=week, window_minutes=10080, resets_at=1798600000))), self.at())
    def log(self, rows, name='2026/12/24/rollout-1.jsonl', mode='w'):
        f = X.LOGS / name; f.parent.mkdir(parents=True, exist_ok=True)
        with f.open(mode, encoding='utf-8') as s: s.write(''.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) + '\n' for r in rows))
        return f
    def works(self): return {k: (x['calls'], x['total']) for k, x in claude_use.per_work(board.read(X.home(), {})).items()}

    def test_no_log_means_not_available(self): self.assertEqual(X.update(self.r), {}); self.assertIsNone(X.data())

    def test_numbers_split_the_way_codex_counts_them(self):
        self.log([self.meta(), self.used(100, 600, 50), self.used(10, 700, 5)]); X.update(self.r); m = X.data()['main']; self.assertEqual((m['calls'], m['fresh'], m['read'], m['out'], m['total']), (2, 110, 1300, 55, 1465))          # المقروء من الذاكرة المؤقتة داخل الإدخال عنده، فلا يُعدّ مرتين

    def test_each_work_by_its_own_card(self):
        self.log([self.meta(), self.used(), self.ran('python3 lab.py card demo --role maker --work scan --task "مشهد"'), self.used(), self.used(), self.ran('python3 lab.py card demo --role maker --work menu --task "x"'), self.used(), self.ran('python3 cycle.py end --result تم'), self.used()])
        X.update(self.r); self.assertEqual(self.works(), {'demo/scan': (2, 1500), 'demo/menu': (1, 750)}); self.assertEqual(X.data()['main']['calls'], 5)          # ما قبل البطاقة وما بعد إغلاق الدورة ليس لعمل بعينه

    def test_a_spawned_role_has_its_own_line(self):
        self.log([self.meta(), self.used()]); self.log([self.meta('t2', role='studio-producer', parent='t1'), self.ran('python3 lab.py handoff demo scan --stage edit --by maker'), self.used()], '2026/12/24/rollout-2.jsonl')
        X.update(self.r); d = X.data(); self.assertEqual((d['main']['calls'], d['agents']['calls']), (1, 1)); self.assertEqual(self.works(), {'demo/scan': (1, 750)}); self.assertEqual(board.read(X.home(), {})['agents']['t2#scan']['type'], 'studio-producer')

    def test_the_share_of_the_plan_is_what_codex_wrote_last(self):
        self.log([self.meta(), self.used(), self.count(12.5, 40.0), self.used(), self.count(13.5, 41.0)]); X.update(self.r); self.assertEqual([(w['used'], w['minutes']) for w in X.data()['share']['windows']], [(13.5, 300), (41.0, 10080)])

    def test_an_older_version_without_usage_records(self):
        self.log([self.meta(), self.count(last=dict(input_tokens=700, cached_input_tokens=600, output_tokens=50))]); X.update(self.r); self.assertEqual(X.data()['main']['total'], 750)
        self.log([self.used(), self.count(last=dict(input_tokens=700, cached_input_tokens=600, output_tokens=50))], mode='a'); X.update(self.r); self.assertEqual(X.data()['main']['calls'], 2)          # وحين يكتب السطرين معاً يُعدّ مرة

    def test_only_what_is_new_is_read_and_never_counted_twice(self):
        f = self.log([self.meta(), self.ran('lab.py card demo --role maker --work scan --task x'), self.used()]); X.update(self.r); X.update(self.r)
        with f.open('a') as s: s.write('{"timestamp":"2026-12-24T11:00:00Z","type":"token_usage_record","payload":{"usage":{"input_tok')                                                   # سطر لم يكتمل
        X.update(self.r); self.assertEqual(self.works(), {'demo/scan': (1, 750)})
        with f.open('a') as s: s.write('ens":700,"cached_input_tokens":600,"output_tokens":50}}}\n')
        X.update(self.r); self.assertEqual(self.works(), {'demo/scan': (2, 1500)})                                                                                                      # والعمل يبقى معروفاً بين قراءتين

    def test_another_repository_is_not_ours(self): self.log([self.meta(cwd='/somewhere/else'), self.used()]); X.update(self.r); self.assertIsNone(X.data())

    def test_no_word_leaves_the_log(self):
        self.log([self.meta(), row('response_item', dict(type='message', role='user', content=[dict(type='input_text', text=SECRET + ' "type":"token_usage_record"')]), self.at()), self.ran(f'python3 lab.py card demo --role maker --work scan --task "{SECRET}"'), self.used(), self.count()]); X.update(self.r)
        self.assertNotIn('السرّي', json.dumps([board.read(X.home(), {}), X.data()], ensure_ascii=False))


if __name__ == '__main__': unittest.main()
