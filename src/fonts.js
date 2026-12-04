export const FONT_GROUPS = {
  Serif: ['Lora', 'Source Serif Pro', 'Zilla Slab', 'PT Serif', 'Literata', 'EB Garamond', 'Latin Modern', 'Aleo', 'Crimson Pro', 'Cormorant Garamond', 'Vollkorn', 'Amiri', 'Crimson Text', 'Alegreya'],
  Sans: ['Source Sans Pro', 'Karla', 'Mulish', 'Lato', 'Titillium Web', 'Work Sans', 'Barlow', 'Jost', 'Fira Sans', 'Roboto', 'Rubik', 'Asap', 'Nunito', 'Open Sans', 'IBM Plex Sans'],
  Mono: ['Inconsolata', 'Source Code Pro', 'IBM Plex Mono', 'Overpass Mono', 'Space Mono', 'Courier Prime'],
  Additional: ['Merriweather', 'Libre Baskerville', 'Spectral', 'Noto Serif', 'Playfair Display', 'Montserrat', 'Poppins', 'Inter', 'Nunito Sans', 'Raleway', 'Source Sans 3', 'Georgia', 'Times New Roman', 'Arial'],
};

const loaded = new Map();
export async function ensureFont(font) {
  if (!font || font === 'same' || ['Georgia', 'Times New Roman', 'Arial'].includes(font)) return;
  if (loaded.has(font)) return loaded.get(font);
  const promise = (async () => {
    const response = await fetch(`public/fonts/${encodeURIComponent(font)}.css`);
    if (!response.ok) throw new Error(`Unable to load ${font}`);
    const style = document.createElement('style');
    style.dataset.documentFont = font;
    style.textContent = (await response.text()).replaceAll('/public/fonts/', new URL('public/fonts/', document.baseURI).href);
    document.head.append(style);
    await Promise.all([document.fonts.load(`14px "${font}"`), document.fonts.load(`bold 14px "${font}"`), document.fonts.load(`italic 14px "${font}"`)]);
  })();
  loaded.set(font, promise);
  return promise;
}
