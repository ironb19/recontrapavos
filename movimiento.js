/* La página responde al desplazamiento. */
if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
  const entre = v => Math.min(1, Math.max(0, v));
  document.body.classList.add('ap');

  // 1. Títulos que se encienden palabra por palabra.
  const titulos = $$('main h2').map(h => {
    const palabras = [], textos = [];
    const nodos = document.createTreeWalker(h, NodeFilter.SHOW_TEXT);
    while (nodos.nextNode()) textos.push(nodos.currentNode);
    for (const t of textos) {
      t.replaceWith(...t.textContent.split(/(\s+)/).filter(Boolean).map(x => {
        if (!x.trim()) return document.createTextNode(x);
        const s = document.createElement('span');
        s.className = 'ap-palabra';
        s.textContent = x;
        palabras.push(s);
        return s;
      }));
    }
    return [h, palabras];
  });

  // 2. Las tarjetas crecen hasta su tamaño mientras suben.
  const crecen = $$('.programas .tarjeta, .episodio, .cabina, .disco, .caja, .panel .fotos');

  // 3. La galería del estudio se queda fija y avanza de lado.
  const galeria = $('.estudio'), pista = document.createElement('div'), fijo = document.createElement('div');
  pista.className = 'ap-pista';
  fijo.className = 'ap-fijo';
  galeria.before(pista);
  pista.append(fijo);
  fijo.append(galeria);
  let sobra = 0;
  const medir = () => {
    sobra = Math.max(0, galeria.scrollWidth - fijo.clientWidth + 12);
    pista.style.height = `${fijo.offsetHeight + sobra}px`;
  };

  const portada = $('#inicio .inicio');
  let pendiente = false;
  const pintar = () => {
    pendiente = false;
    const alto = innerHeight;
    // 4. La portada se aleja y se desvanece.
    const sale = entre(scrollY / (alto * .9));
    portada.style.translate = `0 ${sale * 90}px`;
    portada.style.scale = String(1 - sale * .14);
    portada.style.opacity = String(1 - sale * .8);
    for (const [h, palabras] of titulos) {
      const p = entre((alto * .92 - h.getBoundingClientRect().top) / (alto * .38));
      palabras.forEach((s, i) => s.style.setProperty('--p', entre(p * (palabras.length + 1) - i)));
    }
    for (const e of crecen) {
      const p = entre((alto - e.getBoundingClientRect().top) / (alto * .5));
      e.style.scale = String(.84 + .16 * p);
      e.style.translate = `0 ${(1 - p) * 60}px`;
    }
    const avance = sobra ? entre((72 - pista.getBoundingClientRect().top) / sobra) : 0;
    galeria.style.translate = `${-sobra * avance}px 0`;
  };
  const pedir = () => { if (!pendiente) { pendiente = true; requestAnimationFrame(pintar); } };
  addEventListener('scroll', pedir, { passive: true });
  addEventListener('resize', () => { medir(); pedir(); });
  addEventListener('load', () => { medir(); pintar(); });
  // Con teclado, el enlace enfocado de la galería se trae a la vista.
  galeria.addEventListener('focusin', e => {
    scrollTo({ top: scrollY + pista.getBoundingClientRect().top - 72 + Math.min(e.target.offsetLeft, sobra) });
  });
  medir();
  pintar();
}
