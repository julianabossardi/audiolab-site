// Reduz fotos no navegador de quem edita, antes de o Decap receber o arquivo.
// Intercepta a escolha de arquivo, troca a imagem pela versão menor e repassa.
// JPEG, PNG e WebP: lado maior até 1600px. PNG sem transparência vira JPEG.
// GIF, SVG, PDF e o que não for possível abrir seguem como vieram.
(function () {
  var MAX_LADO = 1600;
  var QUALIDADE = 0.82;
  var MINIMO = 300 * 1024; // abaixo disso, e já dentro do tamanho, não mexe
  var prontos = new WeakSet();

  function temTransparencia(ctx, w, h) {
    var d = ctx.getImageData(0, 0, w, h).data;
    for (var i = 3; i < d.length; i += 4) if (d[i] < 255) return true;
    return false;
  }

  async function reduz(file) {
    if (!/^image\/(jpeg|png|webp)$/.test(file.type)) return file;
    try {
      var img = await createImageBitmap(file, { imageOrientation: "from-image" });
      var escala = Math.min(1, MAX_LADO / Math.max(img.width, img.height));
      if (escala === 1 && file.size < MINIMO) return file;
      var canvas = document.createElement("canvas");
      canvas.width = Math.max(1, Math.round(img.width * escala));
      canvas.height = Math.max(1, Math.round(img.height * escala));
      var ctx = canvas.getContext("2d", { willReadFrequently: true });
      ctx.imageSmoothingQuality = "high";
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      img.close();

      var tipo = file.type;
      if (tipo === "image/png" && !temTransparencia(ctx, canvas.width, canvas.height)) tipo = "image/jpeg";
      var blob = await new Promise(function (ok) { canvas.toBlob(ok, tipo, QUALIDADE); });
      if (!blob || blob.size >= file.size) return file;

      var ext = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" }[blob.type];
      var nome = blob.type === file.type ? file.name : file.name.replace(/\.[^.]+$/, "") + "." + ext;
      console.info("[imagens] " + file.name + ": " + Math.round(file.size / 1024) + " KB → " + Math.round(blob.size / 1024) + " KB");
      return new File([blob], nome, { type: blob.type, lastModified: file.lastModified });
    } catch (e) {
      console.warn("[imagens] não consegui reduzir " + file.name, e);
      return file;
    }
  }

  document.addEventListener("change", function (ev) {
    var input = ev.target;
    if (!input || input.type !== "file" || !input.files || !input.files.length) return;
    if (prontos.has(input)) { prontos.delete(input); return; } // já reduzido: deixa passar
    var originais = Array.from(input.files);
    if (!originais.some(function (f) { return /^image\/(jpeg|png|webp)$/.test(f.type); })) return;

    ev.stopImmediatePropagation();
    Promise.all(originais.map(reduz)).then(function (novos) {
      var dt = new DataTransfer();
      novos.forEach(function (f) { dt.items.add(f); });
      input.files = dt.files;
      prontos.add(input);
      input.dispatchEvent(new Event("change", { bubbles: true }));
    });
  }, true);
})();
