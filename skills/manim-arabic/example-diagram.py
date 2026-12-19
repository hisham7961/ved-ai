from manim import *
config.pixel_width, config.pixel_height = 1080, 1920   # عمودي كبقية الاستوديو
config.frame_width, config.frame_height = 9, 16
INK, ACCENT = "#0A1733", "#DB2777"
F = "IBM Plex Sans Arabic"

class Diagram(Scene):
    """مخطط توضيحي: ما لا تُظهره لقطة شاشة واحدة."""
    def construct(self):
        self.camera.background_color = INK
        title = MarkupText("التخطّي قرار المنصة", font=F, font_size=44, color=WHITE).to_edge(UP, buff=1.6)
        box_l = RoundedRectangle(width=3.4, height=1.6, corner_radius=.25, color=ACCENT).shift(LEFT*2.1)
        box_r = RoundedRectangle(width=3.4, height=1.6, corner_radius=.25, color=WHITE).shift(RIGHT*2.1)
        lbl_l = MarkupText("المنصة", font=F, font_size=32, color=ACCENT).move_to(box_l)
        lbl_r = MarkupText("واتساب", font=F, font_size=32, color=WHITE).move_to(box_r)
        arrow = Arrow(box_l.get_right(), box_r.get_left(), buff=.1, color=WHITE, stroke_width=4)
        note = MarkupText("لم تُجرَّب محاولة", font=F, font_size=30, color=ACCENT).next_to(arrow, DOWN, buff=.9)
        self.play(Write(title), run_time=.9)
        self.play(Create(box_l), FadeIn(lbl_l), run_time=.7)
        self.play(Create(box_r), FadeIn(lbl_r), run_time=.7)
        self.play(GrowArrow(arrow), run_time=.6)
        self.play(FadeIn(note, shift=UP*.3), run_time=.6)
        self.wait(.6)
