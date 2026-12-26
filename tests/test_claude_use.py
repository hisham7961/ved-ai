"""عدّاد كلود: أعداد من سجل محلي بلا أن يخرج منه نصّ، وكل نداء يُعدّ مرة، وسبب كل دور من وسمه."""
import json, unittest
from unittest.mock import patch
from tools import claude_use as C
from tests.test_lab import Base

SECRET = 'كلام المالك السرّي'


def said(i, n=(2, 10, 1000, 50), t='2026-12-24T10:00:00.000Z', text=SECRET): return dict(type='assistant', timestamp=t, message=dict(id=f'msg_{i}', model='claude-x', content=[dict(type='text', text=text + ' "usage":{"input_tokens":999999}')], usage=dict(input_tokens=n[0], cache_creation_input_tokens=n[1], cache_read_input_tokens=n[2], output_tokens=n[3], service_tier='standard')))
def turn(kind, origin=None, t='2026-12-24T09:59:00.000Z'): return dict(type='user', timestamp=t, turnOrigin=kind, **({'origin': origin} if origin else {}), message=dict(role='user', content=SECRET))
OWNER, AGENT, BACK, CLOCK = turn('human'), turn('peer', dict(kind='peer', **{'from': 'a1'})), turn('task_notification', dict(kind='task-notification', producer='session-task')), turn('task_notification', dict(kind='task-notification'))


class Use(Base):
    def setUp(self):
        super().setUp(); p = patch.object(C, 'LOGS', self.r / 'logs'); p.start(); self.addCleanup(p.stop); self.home = C.folder(self.r)
    def log(self, rows, name='s.jsonl', mode='w'):
        f = self.home / name; f.parent.mkdir(parents=True, exist_ok=True)
        with f.open(mode, encoding='utf-8') as s: s.write(''.join(json.dumps(r, ensure_ascii=False, separators=(',', ':')) + '\n' for r in rows))
        return f

    def test_no_log_means_not_available(self): self.assertEqual(C.update(self.r), {}); self.assertIsNone(C.data())

    def test_one_call_written_on_three_lines_is_one_call(self):
        self.log([OWNER, said(1, (2, 10, 1000, 5)), said(1, (2, 10, 1000, 5)), said(1, (2, 10, 1000, 50)), said(2)]); C.update(self.r); d = C.data(); self.assertEqual((d['main']['calls'], d['main']['out'], d['main']['read'], d['main']['total']), (2, 100, 2000, 2124)); self.assertIsNone(d['share'])

    def test_each_turn_by_what_started_it(self):
        self.log([OWNER, said(1), AGENT, said(2), said(3), BACK, said(4), CLOCK, said(5)]); C.update(self.r); w = {x['cause']: (x['turns'], x['calls']) for x in C.data()['why']}; self.assertEqual(w, dict(owner=(1, 1), agent=(1, 2), background=(1, 1), schedule=(1, 1)))

    def test_only_what_is_new_is_read_and_never_counted_twice(self):
        f = self.log([CLOCK, said(1)]); C.update(self.r); C.update(self.r); self.log([said(1), said(2)], mode='a')      # نداء يُعاد كتابته بعد ضغط المحادثة
        with f.open('a') as s: s.write('{"type":"assistant","timestamp":"2026-12-24T10:00:00Z","message":{"id":"msg_9","usage":{"input_tok')      # سطر لم يكتمل
        C.update(self.r); d = C.data(); self.assertEqual(d['main']['calls'], 2); self.assertEqual({x['cause']: x['calls'] for x in d['why']}, dict(schedule=2))      # الدور نفسه يُكمل بين قراءتين
        with f.open('a') as s: s.write('ens":1,"cache_creation_input_tokens":1,"cache_read_input_tokens":1,"output_tokens":1}}}\n')
        C.update(self.r); self.assertEqual(C.data()['main']['calls'], 3)

    def test_agents_apart_and_shared_between_their_works(self):
        self.log([OWNER, said(1)]); self.log([said(7, (0, 0, 100, 0)), said(8, (0, 0, 100, 0))], 's/subagents/agent-abc.jsonl'); C.update(self.r); d = C.data(); self.assertEqual((d['main']['calls'], d['agents']['calls'], d['agents']['total']), (1, 2, 200))
        C.link('abc', ['demo/film', 'demo/film-en']); import board; w = C.per_work(board.read(board.state() / 'studio-overview/claude.json', {})); self.assertEqual(w['demo/film'], dict(calls=1, total=100, read=100, input=0, out=0, of=2))
        for bad in ('demo', '../x/y', 'ghost/film'):
            with self.assertRaises(ValueError): C.link('abc', [bad])

    def test_what_reached_an_agent_first_and_how_long_each_part_is(self):
        """«حدّد شو وصل لكل وكيل بأول استدعاء وكم توكن دخل»: التوكنات من أول نداء، وأطوال الأجزاء بلا نصّها."""
        att = lambda k, v: dict(type='attachment', attachment=dict(type=k, content=v)); f = self.log([dict(type='user', message=dict(role='user', content=SECRET)), att('instructions', 'ت' * 500), att('skill_listing', 'م' * 90), said(1, (2, 300, 700, 5)), said(2, (2, 10, 2000, 5))], 's/subagents/agent-abc.jsonl')
        f.with_name('agent-abc.meta.json').write_text(json.dumps(dict(agentType='studio-producer', description='x'))); C.update(self.r); d = C.data(); r = d['first'][0]
        self.assertEqual((r['type'], r['n'], r['first']), ('studio-producer', 1, 1002)); self.assertGreater(r['parts']['rules'], 500); self.assertEqual(r['parts']['task'], len(SECRET) + 2); self.assertEqual(r['parts']['tools'], 0)
        import board; self.assertNotIn('السرّي', (board.state() / 'studio-overview/claude.json').read_text(encoding='utf-8'))

    def test_one_film_and_all_who_worked_on_it_are_one_group(self):
        for a, w, card in (('a1', ['demo/film', 'demo/film-car'], False), ('a2', ['demo/film'], True), ('a3', ['demo/other'], True)): self.log([said(a, (0, 10, 100, 1))], f's/subagents/agent-{a}.jsonl'); C.update(self.r); C.link(a, w, card)
        got = {x['way']: x for x in C.data()['compare']}; self.assertEqual(sorted(got), ['after', 'mixed']); self.assertEqual((got['mixed']['agents'], got['mixed']['input'], got['mixed']['read'], got['mixed']['works']), (2, 20, 200, ['demo/film', 'demo/film-car']))

    def test_a_cold_start_is_told(self):
        self.log([CLOCK, said(1, (2, 600_000, 59_580, 9)), said(2)]); C.update(self.r); d = C.data(); self.assertEqual((d['cold'], d['coldWrite'], d['context']), (1, 600_000, 1012))

    def test_real_cost_follows_the_price_not_the_count(self):
        """قراءة مليون وحدة أرخص من كتابة خمسين ألفاً. والمدير يدفع كتابة الساعة، والوكيل كتابة خمس الدقائق."""
        n = dict(calls=1, fresh=100, write=1000, read=20_000, out=10); self.assertEqual((C.cost(n), C.cost(n, True)), (100 + 1250 + 1000 + 50, 100 + 2000 + 1000 + 50)); self.assertLess(C.cost(dict(read=1_000_000)), C.cost(dict(write=50_000)))
        self.log([OWNER, said(1, (100, 1000, 20_000, 10))]); C.update(self.r); d = C.data(); self.assertEqual((d['cost']['main'], d['days'][0]['cost']), (3150, 3150))

    def test_a_wait_past_five_minutes_is_counted_even_between_two_reads(self):
        a = 's/subagents/agent-w.jsonl'; self.log([said(1, (0, 60_000, 0, 9)), said(2, (0, 500, 60_000, 9)), said(3, (0, 61_000, 0, 9))], a); C.update(self.r); self.log([said(4, (0, 400, 61_000, 9)), said(5, (0, 62_000, 0, 9))], a, 'a'); C.update(self.r); C.update(self.r)
        c = C.data()['cost']; self.assertEqual((c['late'], c['lateCost']), (2, round(1.25 * 123_000)))

    def test_a_short_wait_a_first_call_and_a_squeeze_are_not_waits(self):
        self.log([said(1, (0, 60_000, 0, 9)), said(2, (0, 900, 60_000, 9)), said(3, (0, 9_000, 8_000, 9))], 's/subagents/agent-ok.jsonl'); C.update(self.r); self.assertEqual(C.data()['cost']['late'], 0)      # الضغط يصغّر المحادثة ولا يعيد كتابتها

    def test_agents_side_by_side_say_the_level_they_really_worked_at(self):
        """مستوى التفكير وزمنه من حقول السجل بعد الرسالة، لا من كلام الرسالة ولا مما طُلب للوكيل. وكل جزء تفكير يُجمع إلى رسالته."""
        def say(i, sec, **more): m = said(i, (0, 1000, 0, 100), text=SECRET + ' "perTurnEffort":"low" "thinkingDurationMs":7'); return dict(message=m['message'], **more, type='assistant', timestamp=f'2026-12-24T10:00:{sec:02}.000Z', perTurnEffort='high')
        self.log([say(1, 0, thinkingDurationMs=90_000), say(1, 1), say(2, 30, thinkingDurationMs=30_000), say(2, 31, thinkingDurationMs=1000)], 's/subagents/agent-abc.jsonl'); r = C.one('abc', self.r)
        self.assertEqual((r['level'], r['calls'], r['think'], r['longest'], r['seconds'], r['cost']), ('high', 2, 121, 90, 31, 2 * (1250 + 500)))
        self.log([said(1)], 's/subagents/agent-old.jsonl'); self.assertEqual((C.one('old', self.r)['level'], C.one('old', self.r)['think']), ('غير مكتوب', 0))      # سجل لا يذكر المستوى لا يُخمَّن له
        with self.assertRaises(ValueError): C.one('ghost', self.r)

    def ran(self, cmd): return dict(type='assistant', timestamp='2026-12-24T10:00:00.000Z', message=dict(id='msg_c', content=[dict(type='tool_use', name='Bash', input=dict(command=cmd))]))
    def ties(self): import board; return board.read(board.state() / 'studio-overview/claude.json', {}).get('works', {})

    def test_an_agent_is_tied_to_its_work_by_its_own_card(self):
        self.log([OWNER, self.ran('python3 lab.py card demo --role maker --work other --task x'), said(1)])                                                                        # بطاقة يكتبها المدير لغيره لا تربط أحداً
        self.log([self.ran('python3 lab.py card demo --role maker --work scan --task "مشهد"'), said(2)], 's/subagents/agent-a1.jsonl')
        self.log([self.ran('python3 lab.py handoff demo menu --stage edit --by maker --out x'), said(3)], 's/subagents/agent-a2.jsonl')
        self.log([dict(type='user', message=dict(role='user', content='`python3 lab.py card demo --role reviewer --work scan --task y`')), said(4)], 's/subagents/agent-a3.jsonl')       # مراجع بلا أوامر: من البطاقة التي وصلته
        self.log([self.ran('python3 lab.py card ghost --role maker --work scan --task x'), said(5)], 's/subagents/agent-a4.jsonl')                                                   # مشروع غير موجود
        C.update(self.r); self.assertEqual(self.ties(), dict(a1=['demo/scan'], a2=['demo/menu'], a3=['demo/scan']))
        self.log([self.ran('python3 lab.py card demo --role maker --work film --task x'), said(6)], 's/subagents/agent-a1.jsonl', 'a'); C.update(self.r); self.assertEqual(self.ties()['a1'], ['demo/film', 'demo/scan'])          # وأكمل عملاً ثانياً

    def test_the_manager_share_goes_by_what_was_in_hand(self):
        import board, together
        held = [('demo/scan', '2026-12-24T10:00:00', '2026-12-24T11:00:00'), ('demo/menu', '2026-12-24T10:30:00', '')]
        with patch.object(together, 'me', lambda: 'claude-1'), patch.object(together, 'spans', lambda: held):
            self.log([OWNER, *(said(i, (0, 0, 100, 0), t) for i, t in enumerate(('2026-12-24T09:00:00.000Z', '2026-12-24T10:10:00.000Z', '2026-12-24T10:40:00.000Z', '2026-12-24T12:00:00.000Z')))]); C.update(self.r)
        d = board.read(board.state() / 'studio-overview/claude.json', {}); self.assertEqual({k: (v['calls'], v['read']) for k, v in d['near'].items()}, {'demo/scan': (1.5, 150), 'demo/menu': (1.5, 150)}); self.assertEqual(d['days']['2026-12-24']['by']['claude-1']['calls'], 4)

    def test_no_word_leaves_the_log(self):
        self.log([OWNER, said(1), AGENT, said(2)]); C.update(self.r); kept = ''.join(f.read_text(encoding='utf-8') for f in (*(self.r / 'studio-state').rglob('*.json'), *(self.r / '.studio-local').rglob('*.json'))); self.assertIn('msg_1', kept); self.assertNotIn('السرّي', kept); self.assertNotIn('999999', kept); self.assertNotIn(SECRET, json.dumps(C.data(), ensure_ascii=False))


if __name__ == '__main__': unittest.main()
