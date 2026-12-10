// Cor própria de projeto ("cor" em src/_data/projectBrands.js): a partir de uma cor só,
// monta o conjunto de variantes que o site usa (as mesmas que os três
// projetos principais têm à mão em audiolab-tokens.css), escurecendo o
// que for preciso para o texto continuar legível.
//
// base   faixas, filetes e marcadores: a cor exata do projeto
// on     texto sobre a base (sigla na placa): branco ou petróleo escuro
// text   texto na cor do projeto sobre fundo claro: contraste ≥ 4,5:1
// soft   fundo claro das etiquetas: 12% da cor sobre branco
// hero   fundo do herói, texto branco por cima: contraste ≥ 7:1
// dark   fundo das seções escuras do projeto: contraste ≥ 10:1
const BRANCO = [255, 255, 255];
const ESCURO = [6, 21, 30]; // --petrol-950

function hexParaRgb(hex) {
  let h = String(hex || "").trim().replace(/^#/, "");
  if (/^[0-9a-f]{3}$/i.test(h)) h = h.replace(/./g, "$&$&");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
const rgbParaHex = (c) => "#" + c.map((v) => Math.round(v).toString(16).padStart(2, "0")).join("");
const luminancia = (c) => {
  const [r, g, b] = c.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contraste = (a, b) => { const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m); return (x + 0.05) / (y + 0.05); };
const mistura = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

// Escurece a cor aos poucos até o branco ter o contraste pedido.
function escurecer(c, alvo) {
  for (let t = 0; t <= 1; t += 0.01) {
    const d = mistura(c, [0, 0, 0], t);
    if (contraste(d, BRANCO) >= alvo) return d;
  }
  return [0, 0, 0];
}

function variantes(hex) {
  const c = hexParaRgb(hex);
  if (!c) return null;
  return {
    base: rgbParaHex(c),
    on: rgbParaHex(contraste(c, BRANCO) >= contraste(c, ESCURO) ? BRANCO : ESCURO),
    text: rgbParaHex(escurecer(c, 4.5)),
    soft: rgbParaHex(mistura(BRANCO, c, 0.12)),
    hero: rgbParaHex(escurecer(c, 7)),
    dark: rgbParaHex(escurecer(c, 10)),
  };
}

module.exports = { variantes, hexParaRgb };
