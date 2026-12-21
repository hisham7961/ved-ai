"""فحص النصوص: ما يُرفض وما يمرّ. كل حالة هنا وقعت فعلاً في سطر أو عنوان."""
import sys, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import lint_copy


class Lazim(unittest.TestCase):
    def test_clitic_then_subject_is_correct(self):
        for t in ('وصلكم الطلب؟', 'وصلني الطلب متأخر', 'يوصله التأكيد لحظة ما يطلب'):
            self.assertIsNone(lint_copy.lazim(t), t)

    def test_clitic_without_subject_is_rejected(self):
        for t in ('أرسلتَ تحيةً ووصلته بلا اسم', 'الرسالة وصلتهم'):
            self.assertIsNotNone(lint_copy.lazim(t), t)

    def test_direct_object_is_rejected(self):
        self.assertIsNotNone(lint_copy.lazim('وصلت جمهورك كله'))

    def test_subject_or_preposition_passes(self):
        for t in ('وصلت الرسالة', 'وصلت إلى العميل'):
            self.assertIsNone(lint_copy.lazim(t), t)


if __name__ == '__main__':
    unittest.main()
