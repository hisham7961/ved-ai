"""تقسيم الكلام المكتوب تحت المشهد: السطر الطويل ينقسم حيث يتنفّس المعنى لا في منتصفه الحسابي."""
import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import remotion_build as rb


def halves(text):
    words = [{'w': w} for w in text.split()]
    k = rb.split(words)
    return ' '.join(x['w'] for x in words[:k]), ' '.join(x['w'] for x in words[k:])


class Split(unittest.TestCase):
    def test_adjective_stays_with_its_noun(self):
        self.assertEqual(halves("and you get to share the good news with the little girl's dad"),
                         ('and you get to share the good news', "with the little girl's dad"))

    def test_arabic_breaks_before_a_link(self):
        self.assertEqual(halves('ترسل لكل زبون رابط التتبع الخاص بطلبه من لوحة وحدة قدامك'),
                         ('ترسل لكل زبون رابط التتبع الخاص بطلبه', 'من لوحة وحدة قدامك'))

    def test_falls_back_to_the_middle(self):
        a, b = halves('كلمة ثانية ثالثة رابعة خامسة سادسة سابعة ثامنة')
        self.assertLess(abs(len(a) - len(b)), 10)


if __name__ == '__main__':
    unittest.main()
