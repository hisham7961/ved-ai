/* صور OTP وQR وسوشال وGPS: أيقونات خطوات (MINI) وتخطيطات شرح (LAYOUT) وتخطيطات ترسم عنوانها بنفسها (OWN)، يجمعها still.ts. */
import {type Ctx} from './kit';
import {type Lay, type Step, type Still} from './still';

export const MINI: Record<string, (c: Ctx) => string> = {};
export const LAYOUT: Record<string, Lay> = {};
export const OWN: Record<string, (c: Ctx, st: Step[], s: Still, end: number) => string> = {};
