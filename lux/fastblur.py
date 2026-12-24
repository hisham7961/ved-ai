"""ضباب واسع سريع: cv2.GaussianBlur نفسه حين يكون نصف القطر صغيراً، وعلى صورة مصغَّرة حين يكبر.
السبب مقيس ٢٠٢٦-١٢-٢٤: وهج الإنهاء (٨ و٣٠ و٩٠ على مقاس ٢١٦٠×٣٨٤٠) كان يأكل وقت معالج أكثر من تصيير المشهد نفسه. الفرق عن الأصل دون درجة من ٢٥٥."""
import cv2,numpy as np
def G(x,k,s=None,**kw):
    s=k if s is None else s; f=1
    while s/f>=8: f*=2
    if f==1 or min(x.shape[:2])//f<24: return cv2.GaussianBlur(x,(0,0),s)
    h,w=x.shape[:2]; W,H=max(1,round(w/f)),max(1,round(h/f)); p=int(3*s/f)+2      # حاشية معكوسة كي تبقى الحوافّ كما يفعل الأصل
    m=cv2.copyMakeBorder(cv2.resize(x,(W,H),interpolation=cv2.INTER_AREA),p,p,p,p,cv2.BORDER_REFLECT_101); m=cv2.GaussianBlur(m,(0,0),sigmaX=s*W/w,sigmaY=s*H/h)
    r=cv2.resize(m[p:-p,p:-p],(w,h),interpolation=cv2.INTER_CUBIC); return np.maximum(r,0) if x.min()>=0 else r
