"""ضباب واسع سريع: cv2.GaussianBlur نفسه حين يكون نصف القطر صغيراً، وعلى صورة مصغَّرة حين يكبر.
السبب مقيس ٢٠٢٦-١٢-٢٤: وهج الإنهاء (٨ و٣٠ و٩٠ على مقاس ٢١٦٠×٣٨٤٠) كان يأكل وقت معالج أكثر من تصيير المشهد نفسه.
الفرق عن الأصل درجة من ٢٥٥ على الأكثر، عند الحافة أيضاً: مراجع مستقل قاس ٧٫٦ هناك في الصيغة الأولى، فصارت الحاشية تُعكس على الصورة نفسها قبل التصغير بعدد صحيح."""
import cv2,numpy as np
def G(x,k,s=None,**kw):
    s=k if s is None else s; f=1
    while s/f>=8: f*=2
    if f==1 or min(x.shape[:2])//f<24: return cv2.GaussianBlur(x,(0,0),s)
    h,w=x.shape[:2]; p=f*(int(4*s/f)+2); H,W=h+(-h)%f,w+(-w)%f                      # الحاشية كما يفعل الأصل، ثم التصغير بعدد صحيح فلا يزيح الحافة
    m=cv2.copyMakeBorder(x,p,p+H-h,p,p+W-w,cv2.BORDER_REFLECT_101); m=cv2.resize(m,(m.shape[1]//f,m.shape[0]//f),interpolation=cv2.INTER_AREA)
    q=p//f-2; m=cv2.GaussianBlur(m,(0,0),s/f)[q:q+H//f+4,q:q+W//f+4]
    m=cv2.resize(m,None,fx=f,fy=f,interpolation=cv2.INTER_CUBIC)[2*f:2*f+h,2*f:2*f+w]; return np.maximum(m,0) if x.min()>=0 else m
