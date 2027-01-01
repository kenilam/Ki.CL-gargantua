/** Draws the text of `words` where the browser laid it out, word by word, so wrapping and direction are its own. */
const toPicture = (
  words: HTMLElement,
  { height, width }: { height: number; width: number }
) => {
  const picture = new OffscreenCanvas(width, height);
  const context = picture.getContext('2d')!;
  const origin = words.getBoundingClientRect();
  const ratio = width / origin.width;
  const texts = document.createTreeWalker(words, NodeFilter.SHOW_TEXT);
  const segments = new Intl.Segmenter(undefined, { granularity: 'word' });
  const range = document.createRange();

  context.scale(ratio, ratio);
  context.textBaseline = 'alphabetic';

  while (texts.nextNode()) {
    const text = texts.currentNode as Text;
    const style = getComputedStyle(text.parentElement!);

    context.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
    context.fillStyle = style.color;
    context.letterSpacing =
      style.letterSpacing === 'normal' ? '0px' : style.letterSpacing;
    context.direction = style.direction === 'rtl' ? 'rtl' : 'ltr';

    for (const { index, segment } of segments.segment(text.data)) {
      range.setStart(text, index);
      range.setEnd(text, index + segment.length);

      const box = range.getBoundingClientRect();
      const { fontBoundingBoxAscent: ascent, fontBoundingBoxDescent: descent } =
        context.measureText(segment);
      const x =
        (context.direction === 'rtl' ? box.right : box.left) - origin.left;

      context.fillText(
        style.textTransform === 'uppercase'
          ? segment.toLocaleUpperCase(
              document.documentElement.lang || undefined
            )
          : segment,
        x,
        box.top - origin.top + (box.height - ascent - descent) / 2 + ascent
      );
    }
  }

  return picture;
};

export { toPicture };
