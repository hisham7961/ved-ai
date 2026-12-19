"""«من يخبرك أن المجاني له سقف؟» — مخطط لا تُظهره لقطة شاشة.
الأدلة: ميتا (١٠٠٠ رسالة خدمة مجانية شهرياً لكل رقم، والخصم من ١٠٠١)،
وزد تنشرها صراحةً ١٦ ديسمبر ٢٠٢٦، وسلة تقول «لا يُخصم» بلا قيد ١٣ ديسمبر ٢٠٢٦.
لا ادعاء هنا: ثلاثة اقتباسات مؤرّخة، ولا يُنسب لأحد تحمّلٌ ولا تأخّر.
"""
from manim import *

config.pixel_width, config.pixel_height = 1080, 1920
config.frame_width, config.frame_height = 9, 16
INK, ACCENT, SOFT = "#0A1733", "#DB2777", "#8892B0"
F = "IBM Plex Sans Arabic"

def ar(s, size=34, color=WHITE, weight=NORMAL):
    """MarkupText دائماً: الكلمة العربية المفردة في Text تخرج بعرض صفر بصمت."""
    return MarkupText(s, font=F, font_size=size, color=color, weight=weight)

class FreeTier(Scene):
    def construct(self):
        self.camera.background_color = INK

        title = ar("المجاني له سقف", 56, WHITE, BOLD).to_edge(UP, buff=1.3)
        self.play(Write(title), run_time=.8)

        # عدّاد الألف: شريط يمتلئ ثم يتجاوز
        bar_bg = RoundedRectangle(width=6.4, height=.62, corner_radius=.31,
                                  color=SOFT, stroke_width=3).shift(UP*1.1)
        cap = ar("١٠٠٠ رسالة خدمة مجانية شهرياً", 30, SOFT).next_to(bar_bg, UP, buff=.45)
        self.play(Create(bar_bg), FadeIn(cap), run_time=.8)

        fill = RoundedRectangle(width=.1, height=.5, corner_radius=.25,
                                color=ACCENT, fill_color=ACCENT, fill_opacity=1, stroke_width=0)
        fill.move_to(bar_bg.get_left() + RIGHT*.06, aligned_edge=LEFT)
        self.add(fill)
        self.play(fill.animate.stretch_to_fit_width(6.2).move_to(
            bar_bg.get_left() + RIGHT*.1, aligned_edge=LEFT), run_time=1.6, rate_func=linear)

        over = ar("ومن الرسالة ١٠٠١ يبدأ الخصم", 32, ACCENT, BOLD).next_to(bar_bg, DOWN, buff=.6)
        self.play(FadeIn(over, shift=UP*.25), run_time=.7)
        self.wait(.3)

        # من يقولها ومن لا يقولها — مصدران مؤرّخان
        self.play(FadeOut(VGroup(bar_bg, fill, cap, over)), run_time=.5)
        row1 = VGroup(ar("زد", 34, WHITE, BOLD), ar("تنشر السقف صراحةً", 30, SOFT)).arrange(DOWN, buff=.22)
        row2 = VGroup(ar("سلة", 34, WHITE, BOLD), ar("«لا يُخصم» بلا قيد", 30, SOFT)).arrange(DOWN, buff=.22)
        rows = VGroup(row1, row2).arrange(DOWN, buff=1.15).shift(DOWN*.3)
        # لا علامة ✓: رسمها يلتبس بالرقم ٧ في سياق عربي، كما التبست «·» بالصفر
        tick = ar("معلَن", 30, ACCENT, BOLD).next_to(row1, RIGHT, buff=.75)
        qmark = ar("غير معلَن", 30, SOFT, BOLD).next_to(row2, RIGHT, buff=.75)
        self.play(FadeIn(row1, shift=RIGHT*.3), FadeIn(tick), run_time=.7)
        self.play(FadeIn(row2, shift=RIGHT*.3), FadeIn(qmark), run_time=.7)

        note = ar("اقرأ سقف رقمك قبل الحملة", 32, WHITE, BOLD).to_edge(DOWN, buff=2.2)
        self.play(FadeIn(note, shift=UP*.3), run_time=.7)
        self.wait(.8)
