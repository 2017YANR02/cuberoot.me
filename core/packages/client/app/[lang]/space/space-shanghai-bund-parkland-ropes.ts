import { course } from './space-shanghai-bund-parkland-course';
import { slide } from './space-shanghai-bund-parkland-slide';
import { forecourt, frame, stairs, towerKit, upperDeck } from './space-shanghai-bund-parkland-tower';
import type { Park } from './space-shanghai-bund-parkland-kit';

export function magicJungle(k:Park) {
  const t=towerKit(k);
  forecourt(t);
  frame(t);
  stairs(t);
  upperDeck(t);
  course(t);
  slide(t);
}
