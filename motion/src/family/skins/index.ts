/* هيئة لكل علامة. مفتاحها هو قيمة skin في family.json الخاص بالمشروع. */
import type {Skin} from '../skin';
import lynomia from './lynomia';
import {wide, thumb, wipe} from './lynomia_wide';
import storesyria from './storesyria';
import deliverysyria from './deliverysyria';
import rubik from './rubik';
import hydrogen from './hydrogen';
import nexora from './nexora';
import lavkoo from './lavkoo';
import daralarous from './daralarous';
import sycos from './sycos';
import iraq from './iraq';
export const skins: Record<string, Skin> = {lynomia: {...lynomia, wide, thumb, wipe: (a, b, k, s) => (s.W ? wipe : lynomia.wipe!)(a, b, k, s)}, storesyria, deliverysyria, rubik, hydrogen, nexora, lavkoo, daralarous, sycos, iraq};
