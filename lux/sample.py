"""مشهد عيّنة بلا مشروع: كرة زجاج وحلقة معدن على حجر. يثبت أن المحرّك يعمل على هذا الجهاز بخاماته وضوئه وكل حزمه.
    lux/env/bin/python lux/sample.py out.png
"""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import contourpy, cv2, scipy.ndimage, segno, shapely, skimage.measure, uharfbuzz, zxingcpp      # تحتاجها مشاهد كثيرة: غيابها يُعرف هنا لا في وسط عمل
from fontTools.ttLib import TTFont
from lux import *

if __name__ == '__main__':
    new(1080, 1350); world('interior', .28); sweep(plaster('#D9CFC2')); area((-7, -7, 9), (0, 0, 1), (3, 3), 1500, '#FFE6CC'); area((7, -4, 5), (0, 0, 1), (4, 4), 260, '#CFE0F2')
    cylinder(2.1, .7, (0, 0, .35), stone(), bevel=.06); sphere(1.05, (0, 0, 1.75), glass()); cylinder(1.5, .16, (0, 0, .78), metal(), bevel=.05)
    camera((0, -17, 3.4), (0, 0, 1.35), lens=85); render(sys.argv[1] if len(sys.argv) > 1 else 'sample.png', samples=8, scale=.2)
