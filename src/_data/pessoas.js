const { readFolder } = require("../../lib/content.js");
const { slugify } = require("./projectBrands.js");

// "aba" (campo do CMS) decide onde a pessoa aparece em "Quem faz parte".
// Vazio: quem tem função "Voluntário(a)" vai para Voluntários e o resto
// fica na Equipe. Só a Equipe abre o perfil ao clicar no nome.
const ehVoluntario = (p) => {
  if (p.aba === "Voluntários") return true;
  if (p.aba === "Equipe") return false;
  return /^volunt[aá]ri[oa]s?\b/i.test(String(p.funcao || "").trim());
};

// "slug" é o nome do arquivo (é o que o CMS guarda em "Produzido por").
// "perfil" é o endereço público, feito do nome da pessoa: vários arquivos
// têm nome bagunçado (map-nome-...) e o link vai para currículos.
module.exports = () => {
  const usados = new Set();
  return readFolder("pessoas").map((p) => {
    const base = slugify(p.nome || "") || p.slug;
    let perfil = base;
    for (let i = 2; usados.has(perfil); i++) perfil = base + "-" + i;
    usados.add(perfil);
    return { ...p, voluntario: ehVoluntario(p), perfil };
  });
};
