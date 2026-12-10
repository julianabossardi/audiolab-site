const fs = require("fs");
const path = require("path");
const { slugify } = require("./projectBrands.js");

const MAX_SLUG = 60;

function encurtar(slug) {
  if (slug.length <= MAX_SLUG) return slug;
  const corte = slug.slice(0, MAX_SLUG);
  const ultimo = corte.lastIndexOf("-");
  return (ultimo > 20 ? corte.slice(0, ultimo) : corte).replace(/-+$/, "");
}

module.exports = () => {
  const dir = path.join(__dirname, "../../content/noticias");
  if (!fs.existsSync(dir)) return [];

  // Duas notícias com o mesmo endereço derrubam o build inteiro no Vercel
  // (erro de permalink duplicado). Se colidir, a segunda ganha "-2", "-3"...
  const usados = new Set();
  const unico = (slug) => {
    let final = slug;
    for (let i = 2; usados.has(final); i++) final = `${slug}-${i}`;
    usados.add(final);
    return final;
  };

  const lista = fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => {
      const data = JSON.parse(fs.readFileSync(path.join(dir, f), "utf8"));
      const arquivo = f.replace(/\.json$/, "");
      // "url_slug" (campo do CMS) troca o endereço da notícia. O endereço
      // antigo (nome do arquivo) continua funcionando, redirecionando.
      // Endereço curto: texto colado por engano no campo (ou no nome do
      // arquivo) vira link enorme, então cortamos em ~60 caracteres, sem
      // quebrar palavra. O endereço completo continua redirecionando.
      const completo = slugify(data.url_slug || "") || arquivo;
      const slug = unico(encurtar(completo));
      return { ...data, slug, slug_antigo: [...new Set([arquivo, completo])] };
    });

  // Endereços antigos só redirecionam se não forem o endereço atual de
  // nenhuma notícia nem já tiverem sido usados por outra (mesmo motivo).
  const redirecionados = new Set();
  for (const n of lista) {
    n.slug_antigo = n.slug_antigo.filter((s) => {
      if (usados.has(s) || redirecionados.has(s)) return false;
      redirecionados.add(s);
      return true;
    });
  }

  return lista.sort((a, b) => new Date(b.data || 0) - new Date(a.data || 0));
};
