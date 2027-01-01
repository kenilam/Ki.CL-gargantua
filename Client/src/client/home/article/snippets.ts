/** Shortened from the experiment's own code, with lines short enough for a phone. */
const HTML = `<canvas content="drawable">
  <header drawable>
    <h1>Gargantua</h1>
  </header>
</canvas>`;

const PICTURE = `// The browser's picture of the words
canvas.onpaint = () => {
  gl.texElementSubImage2D(
    gl.TEXTURE_2D, 0, 0, 0, header
  );
};`;

const FALL = `// For every particle, on every frame
vec3 pull = gravityAt(place);

speed += pull * time;
place += speed * time;`;

const ORBIT = `// The waves close the gap
gap -= 64 * ratio * time
  / (5 * gap ** 3);

// A smaller gap turns faster
turn += time / gap ** 1.5;`;

const SIZE = `// Kilometers from middle to edge
const planet = 1.3 * 6_371;
// 2.6 for each of its Suns
const hole = 2.6 * 100_000_000;

hole / planet; // about 31,000`;

export { FALL, HTML, ORBIT, PICTURE, SIZE };
