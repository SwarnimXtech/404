import { expect, it } from 'vitest';
import { linesToChat } from '../src/engine/ocr';

const line = (text: string, x0: number, x1: number, y0: number, confidence = 90) => ({ text, confidence, bbox: { x0, x1, y0, y1: y0 + 20 } });

it('tells sides apart, joins wrapped lines and drops the clock and message box', () => {
  expect(
    linesToChat(
      [
        line('9:41', 10, 50, 0),
        line('hello there', 20, 200, 60),
        line('my friend 10:32 PM', 20, 220, 84),
        line('hi 10:33 PM ✓✓', 300, 390, 140),
        line('कसैलाई नभन', 20, 180, 200),
        line('blur', 20, 90, 260, 12),
        line('Type a message', 40, 200, 300),
      ],
      400,
    ),
  ).toBe('Other: hello there my friend\nMe: hi\nOther: कसैलाई नभन');
});
