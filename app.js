'use strict';
{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const PLAYLIST_INT = 'https://www.youtube.com/playlist?list=PLZHzpYioa_lBN-dB_L0hJIlLtkgaJY1Vt';

  /* ---------- Aviso breve ---------- */
  const aviso = $('#aviso');
  let avisoReloj;
  const avisar = texto => {
    clearTimeout(avisoReloj);
    aviso.textContent = texto;
    aviso.hidden = false;
    avisoReloj = setTimeout(() => { aviso.hidden = true; }, 3500);
  };
  $$('[data-falta]').forEach(b => b.addEventListener('click', () => avisar(b.dataset.falta)));

  /* ---------- Logo oficial cortado en letras ---------- */
  // Cada letra es la imagen oficial recortada con un polígono (coordenadas en 1200 x 1200).
  const cortesR = [
    [[250, 290], [250, 500]],
    [[364, 290], [367, 410], [378, 432], [388, 500]],
    [[445, 290], [440, 390], [438, 425], [443, 500]],
    [[530, 290], [530, 370], [526, 410], [527, 500]],
    [[604, 290], [604, 500]],
    [[673, 290], [677, 380], [700, 420], [702, 500]],
    [[742, 290], [745, 365], [749, 400], [762, 440], [760, 500]],
    [[842, 290], [848, 378], [846, 402], [893, 425], [900, 500]],
    [[960, 290], [960, 500]]
  ];
  const cortesP = [
    [[240, 440], [0, 420], [0, 900]],
    [[385, 483], [345, 600], [325, 650], [290, 730], [262, 800], [255, 900]],
    [[497, 484], [499, 590], [522, 700], [548, 850], [552, 900]],
    [[747, 484], [745, 541], [716, 640], [716, 690], [690, 800], [680, 900]],
    [[948, 440], [948, 528], [985, 600], [987, 650], [993, 690], [985, 770], [960, 900]],
    [[1200, 420], [1200, 900]]
  ];
  const punto = ([x, y]) => `${((x * 1.6 - 36) / 18.63).toFixed(2)}% ${((y * 1.6 - 502) / 8.76).toFixed(2)}%`;
  const letra = (a, b) => {
    const pol = [...a, ...[...b].reverse()];
    const xs = pol.map(p => p[0]), ys = pol.map(p => p[1]);
    const i = document.createElement('i');
    i.style.clipPath = `polygon(${pol.map(punto).join(',')})`;
    i.style.transformOrigin = punto([(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2]);
    return i;
  };
  // Las dos palabras se superponen en altura: RECONTRA termina en esta línea y PAVOS empieza en ella.
  const LINEA = x => x < 340 ? 446 : x < 800 ? 484 : x < 930 ? 450 : 438;
  const limpiarR = c => c.map(([x, y]) => [x, y === 500 ? LINEA(x) : y]);
  $$('.logo-letras').forEach(caja => {
    cortesR.slice(1).forEach((c, n) => caja.append(letra(limpiarR(cortesR[n]), limpiarR(c))));
    cortesP.slice(1).forEach((c, n) => caja.append(letra(cortesP[n], c)));
  });
  const armarLetras = (caja, paso, dura) => $$('i', caja).map((l, n) => l.animate([
    { opacity: 0, transform: `translateY(${n < 8 ? -60 : 40}%) rotate(${n % 2 ? 14 : -14}deg) scale(.4)` },
    { opacity: 1, transform: 'translateY(3%) rotate(-3deg) scale(1.1)', offset: .7 },
    { opacity: 1, transform: 'none' }
  ], { duration: dura, delay: n * paso, easing: 'ease-out', fill: 'both' }));

  const girar = caja => {
    if (quieto.matches) return;
    caja.classList.remove('gira');
    void caja.getBoundingClientRect();
    caja.classList.add('gira');
  };
  const gorra = $('#girar');
  gorra.addEventListener('click', () => girar(gorra));
  gorra.addEventListener('pointerenter', () => girar(gorra));
  $('.marca').addEventListener('pointerenter', e => girar(e.currentTarget));

  const logo = $('#rearmar');
  logo.addEventListener('click', async () => {
    if (quieto.matches || logo.classList.contains('armando')) return;
    logo.classList.add('armando');
    const pasos = armarLetras($('.logo-letras', logo), 60, 420);
    await Promise.allSettled(pasos.map(p => p.finished));
    logo.classList.remove('armando');
    girar(gorra);
  });

  /* ---------- Intro: diapositivas 1, 2 y 3, una después de otra ---------- */
  const raiz = document.documentElement;
  const intro = $('#intro');
  const pasos = $$('.paso', intro);
  let anims = [], relojes = [], saltada = true;
  const luego = (ms, f) => relojes.push(setTimeout(f, ms));
  const animar = (el, cuadros, op) => { const a = el.animate(cuadros, { fill: 'both', ...op }); anims.push(a); return a; };
  const mostrar = n => pasos.forEach((p, k) => { p.style.visibility = k === n ? 'visible' : 'hidden'; });

  const cerrarIntro = () => {
    if (saltada) return;
    saltada = true;
    relojes.forEach(clearTimeout);
    relojes = [];
    anims.forEach(a => a.cancel());
    anims = [];
    const teniaFoco = intro.contains(document.activeElement);
    raiz.classList.remove('con-intro');
    mostrar(-1);
    $('main').inert = $('.cabecera').inert = false;
    if (teniaFoco) $('.marca').focus({ preventScroll: true });
    try { sessionStorage.setItem('rp-intro', '1'); } catch (e) {}
  };

  // Al final, el gorrito y el logo viajan hasta su lugar exacto en Inicio.
  const aterrizar = () => {
    const op = { duration: 650, easing: 'cubic-bezier(.6,0,.2,1)' };
    for (const [de, a] of [['.final-gorra', '#girar'], ['.final-logo', '#rearmar']]) {
      const x = $(de, intro), r = x.getBoundingClientRect(), s = $(a).getBoundingClientRect();
      x.style.transformOrigin = '0 0';
      animar(x, [{ transform: 'none' }, { transform: `translate(${s.left - r.left}px,${s.top - r.top}px) scale(${s.width / r.width})` }], op);
    }
    animar($('#saltar-intro'), [{ opacity: 1 }, { opacity: 0 }], { duration: 150 });
    animar(intro, [{ backgroundColor: '#F0EFD6' }, { backgroundColor: '#F0EFD600' }], op);
    luego(670, cerrarIntro);
  };

  const empezarIntro = () => {
    saltada = false;
    scrollTo({ top: 0, behavior: 'instant' });
    raiz.classList.add('con-intro');
    $('main').inert = $('.cabecera').inert = true;

    // 1. El gorrito solo
    const g = $('.intro-gorra', intro);
    g.style.transformOrigin = '50% 100%';
    mostrar(0);
    animar(g, [
      { transform: 'translateY(-160%) rotate(-14deg)', easing: 'cubic-bezier(.5,0,.9,.5)' },
      { transform: 'none', offset: .5, easing: 'ease-out' },
      { transform: 'scale(1.12,.84)', offset: .6 },
      { transform: 'translateY(-12%) rotate(4deg)', offset: .78, easing: 'ease-in' },
      { transform: 'none' }
    ], { duration: 750 });
    luego(450, () => girar(g));

    // 2. La frase sola
    luego(1500, () => {
      mostrar(1);
      animar($('.paso-2 p', intro), [{ opacity: 0, transform: 'translateY(14px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
    });

    // 3. El gorrito y RECONTRA PAVOS letra por letra
    luego(3500, () => {
      mostrar(2);
      animar($('.final-gorra', intro), [{ opacity: 0, transform: 'translateX(-30%) rotate(-10deg)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
      anims.push(...armarLetras($('.final-logo', intro), 85, 360));
    });
    luego(5500, aterrizar);
    luego(7000, cerrarIntro);
  };
  $('#saltar-intro').addEventListener('click', cerrarIntro);
  addEventListener('keydown', e => { if (!saltada && e.key === 'Escape') cerrarIntro(); });

  if (raiz.classList.contains('con-intro')) {
    const img = $('#rearmar img');
    let lista = false;
    const arranca = () => { if (!lista) { lista = true; empezarIntro(); } };
    Promise.allSettled([img.decode(), document.fonts.ready]).then(arranca);
    setTimeout(arranca, 1200);
  }

  /* ---------- Menú ---------- */
  const menu = $('#menu'), menuBoton = $('#menu-boton');
  const abrirMenu = si => {
    menu.classList.toggle('abierto', si);
    menuBoton.setAttribute('aria-expanded', String(si));
    menuBoton.textContent = si ? 'Cerrar' : 'Menú';
  };
  menuBoton.addEventListener('click', () => abrirMenu(!menu.classList.contains('abierto')));
  menu.addEventListener('click', e => { if (e.target.closest('a')) abrirMenu(false); });
  addEventListener('keydown', e => {
    if (e.key === 'Escape' && menu.classList.contains('abierto')) { abrirMenu(false); menuBoton.focus(); }
  });

  /* ---------- Últimos episodios: cada programa se actualiza por su cuenta ---------- */
  // El programa 2 es secreto: su nombre, logo y playlist no están en esta página.
  // Llegan en data/programa-2.json el día del estreno, junto con el primer episodio.
  const PROGRAMAS = [
    { caja: '#ep-integilentes', archivo: 'data/integilentes.json', nombre: 'INTEGILENTES', enTexto: 'Integilentes' },
    { caja: '#ep-2', archivo: 'data/programa-2.json', secreto: true }
  ];
  // Copia local de una miniatura; las demás llegan de YouTube.
  const MINIATURAS = { '5oRxy8k9jYE': 'img/mini-5oRxy8k9jYE.webp' };
  const SEMANA = 7 * 24 * 3600 * 1000;
  const esId = id => /^[\w-]{11}$/.test(id || '');

  // Quita el PRÓXIMAMENTE en toda la página y cambia ANÉCDOTAS por VER EPISODIO.
  const estrenar = d => {
    $$('[data-antes]').forEach(e => { e.hidden = true; });
    $$('[data-logo]').forEach(e => { e.src = d.logo; e.alt = d.nombre; e.hidden = false; });
    $$('[data-de]').forEach(e => { e.textContent = ` de ${d.nombre}`; });
    if (d.saludo) $('[data-saludo]').textContent = d.saludo + ' ';
    if (d.confirmacion) $('[data-confirmacion]').textContent = d.confirmacion;
    const lista = $('[data-playlist]');
    lista.hidden = false;
    if (/^https:\/\/www\.youtube\.com\/playlist\?list=[\w-]+$/.test(d.playlist || '')) lista.href = d.playlist;
    else lista.removeAttribute('href');
  };

  const pintarEpisodio = (p, { id, title, published }) => {
    const caja = $(p.caja), fecha = new Date(published || NaN), hayFecha = !isNaN(fecha);
    const edad = Date.now() - fecha;
    $('[data-etiqueta]', caja).textContent =
      (hayFecha && edad >= 0 && edad < SEMANA ? '● Nuevo episodio · ' : '▶ Último episodio · ') + p.nombre;
    $('[data-titulo]', caja).textContent = title;
    $('[data-texto]', caja).textContent = `Ya disponible en nuestro canal. ¡No te pierdas este episodio de ${p.enTexto}!`;
    $('[data-fecha]', caja).textContent = hayFecha ? 'Publicado el ' + fecha.toLocaleDateString('es-PE',
      { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'America/Lima' }) : '';
    $$('[data-enlace]', caja).forEach(a => { if (id) a.href = `https://www.youtube.com/watch?v=${id}`; a.hidden = false; });
    const img = $('[data-mini]', caja);
    const fuentes = (id ? [MINIATURAS[id], `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`, `https://i.ytimg.com/vi/${id}/hqdefault.jpg`] : []).concat(p.logo).filter(Boolean);
    const probar = () => {
      const f = fuentes.shift();
      if (!f) return;
      img.hidden = false;
      img.classList.toggle('es-logo', f === p.logo);
      if (img.getAttribute('src') !== f) img.src = f;
    };
    img.onerror = probar;
    probar();
  };

  const cargarEpisodio = async p => {
    try {
      const r = await fetch(`${p.archivo}?t=${Math.floor(Date.now() / 9e5)}`, { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      const d = await r.json();
      if (!esId(d.id) || !d.title) return; // sin episodio: queda el estado de espera
      if (p.secreto) {
        if (!d.nombre || !/^img\/[\w-]+\.(webp|png)$/.test(d.logo || '')) return;
        p.nombre = p.enTexto = d.nombre;
        p.logo = d.logo;
        estrenar(d);
      }
      pintarEpisodio(p, d);
    } catch (e) {
      // Si falla un programa, su tarjeta conserva lo que ya mostraba y el otro no se entera.
    }
  };
  const cargarTodo = () => PROGRAMAS.forEach(cargarEpisodio);
  cargarTodo();
  setInterval(cargarTodo, 15 * 60 * 1000);

  /* ---------- Fotos de panelistas ---------- */
  // Por foto: archivo, descripción, escritorio [x, y, ancho, giro, capa], celular [x, y, ancho]. Todo en %.
  const FOTOS = {
    bruno: { prop: 1.22, hojas: [[
      ['b1', 'Bruno frente al micrófono con una botella vacía', [33, 8, 37, 2, 3], [44, 9, 48]],
      ['b3', 'Bruno tapándose la cara con las manos', [1, 3, 29, -6, 2], [4, 5, 40]],
      ['b2', 'Bruno detrás de una careta de bebé llorando', [67, 38, 33, 5, 4], [6, 51, 45]]], [
      ['b4', 'Bruno agachado cubriéndose del fotógrafo', [64, 3, 36, 4, 1], [6, 5, 76]],
      ['b5', 'Bruno acomodándose los lentes oscuros', [0, 58, 41, -3, 4], [18, 48, 76]]]] },
    cruces: { prop: 1.22, hojas: [[
      ['c2', 'Cruces con las manos levantadas', [0, 2, 27, 0, 1], [58, 45, 32]],
      ['c5', 'Cruces con un papel en la frente mirando hacia arriba', [30, 2, 36, 0, 2], [50, 4, 45]],
      ['c1', 'Cruces riéndose a carcajadas', [69, 2, 31, 0, 1], [5, 8, 42]]], [
      ['c4', 'Cruces mirando de reojo', [1, 62, 31, -9, 3], [7, 52, 48]],
      ['c3', 'Cruces recibiendo un abrazo', [35, 50, 45, 0, 3], [9, 4, 80]]]] },
    alonso: { prop: 2.15, hojas: [[
      ['a5', 'Alonso con un papel en la frente', [0, 6, 25, -5, 2], [5, 50, 48]],
      ['a2', 'Alonso con una bolsa de fantasma en la cabeza junto a un esqueleto', [23, 1, 22, 5, 3], [4, 5, 46]],
      ['a1', 'Alonso haciendo un gesto con la mano', [77, 6, 20, 5, 3], [50, 10, 43]]], [
      ['a4', 'Alonso en pantalla junto a sus compañeros', [12, 53, 38, -2, 4], [5, 53, 88]],
      ['a3', 'Alonso riéndose', [47, 10, 32, -4, 2], [24, 4, 58]]]] }
  };
  // Al tocar una foto se agranda; con las flechas se pasa a las demás de la misma persona.
  const visor = $('#d-foto');
  let grupo = [], actual = 0;
  const verFoto = n => {
    actual = (n + grupo.length) % grupo.length;
    const de = $('img', grupo[actual]), a = $('img', visor);
    a.src = de.src;
    a.alt = de.alt;
    a.style.width = `min(92vw, 1100px, ${de.naturalWidth * 1.7}px)`;
    a.style.aspectRatio = `${de.naturalWidth}/${de.naturalHeight}`;
    a.style.objectFit = 'contain';
    $('figcaption', visor).textContent = de.alt;
  };
  const ampliar = (fotos, n) => { grupo = fotos; $$('[data-paso]', visor).forEach(b => { b.hidden = fotos.length < 2; }); verFoto(n); visor.showModal(); };
  $$('[data-paso]', visor).forEach(b => b.addEventListener('click', () => verFoto(actual + Number(b.dataset.paso))));
  visor.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') verFoto(actual - 1);
    if (e.key === 'ArrowRight') verFoto(actual + 1);
  });
  $$('[data-fotos]').forEach(caja => {
    const d = FOTOS[caja.dataset.fotos], fotos = [];
    const tira = document.createElement('div');
    tira.className = 'tira';
    tira.style.setProperty('--prop', d.prop);
    d.hojas.forEach((h, n) => {
      const hoja = document.createElement('div');
      hoja.className = 'hoja';
      h.forEach(([f, alt, [x, y, w, r, z], [mx, my, mw]]) => {
        const m = document.createElement('figure');
        m.className = 'foto';
        m.style.cssText = `--x:${x};--y:${y};--w:${w};--r:${r};--z:${z};--mx:${mx};--my:${my};--mw:${mw}`;
        const img = new Image();
        img.loading = 'lazy';
        img.alt = alt;
        img.src = `img/${f}.webp`;
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', `Ampliar foto: ${alt}`);
        b.append(img);
        b.addEventListener('click', () => ampliar(fotos, fotos.indexOf(b)));
        fotos.push(b);
        m.append(b);
        hoja.append(m);
      });
      tira.append(hoja);
    });
    caja.append(tira);
    const fl = document.createElement('div');
    fl.className = 'fl';
    fl.innerHTML = '<button class="btn" type="button" aria-label="Fotos anteriores">←</button><span>1 de 2</span><button class="btn" type="button" aria-label="Más fotos">→</button>';
    const ir = n => tira.scrollTo({ left: n * tira.clientWidth, behavior: quieto.matches ? 'auto' : 'smooth' });
    const [antes, despues] = $$('button', fl);
    antes.addEventListener('click', () => ir(0));
    despues.addEventListener('click', () => ir(1));
    tira.addEventListener('scroll', () => {
      $('span', fl).textContent = `${tira.clientWidth && Math.round(tira.scrollLeft / tira.clientWidth) + 1} de 2`;
    }, { passive: true });
    caja.append(fl);
  });

  $('#ampliar-sinister').addEventListener('click', e => ampliar([e.currentTarget], 0));

  /* ---------- Anécdotas ----------
     El formulario solo envía si index.html trae la dirección del receptor en data-receptor.
     Vacío = recepción cerrada: el formulario ni siquiera se muestra. */
  const form = $('#form-anecdota'), texto = $('#an-texto'), entrada = $('#an-archivos');
  const lista = $('#an-lista'), error = $('#an-error'), listo = $('#an-listo'), cuenta = $('#an-cuenta');
  const MAX = 25 * 1024 * 1024, MAX_ARCHIVOS = 3;
  const RECEPTOR = form.dataset.receptor;
  if (RECEPTOR) {
    $('#an-cerrado').hidden = true;
    form.hidden = $('#abrir-retiro').hidden = false;
    $$('[data-si-abre]').forEach(e => { e.textContent = e.dataset.siAbre; });
  }

  // Texto plano para que el navegador no pida permisos previos que Apps Script no contesta.
  const pedir = async datos => {
    const corte = new AbortController(), reloj = setTimeout(() => corte.abort(), 600000);
    try {
      const r = await fetch(RECEPTOR, { method: 'POST', body: JSON.stringify(datos), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, signal: corte.signal });
      return await r.json();
    } catch (e) {
      return { ok: false, corte: true, error: 'Se cortó la conexión. Inténtalo otra vez.' };
    } finally { clearTimeout(reloj); }
  };
  // Vuelve a dibujar la foto para quitarle ubicación y otros datos ocultos. Si no se puede leer, va como está.
  const sinDatosOcultos = async f => {
    if (!/^image\/(jpeg|png|webp)$/.test(f.type)) return f;
    try {
      const mapa = await createImageBitmap(f), escala = Math.min(1, 2560 / Math.max(mapa.width, mapa.height));
      const c = document.createElement('canvas');
      c.width = Math.round(mapa.width * escala);
      c.height = Math.round(mapa.height * escala);
      c.getContext('2d').drawImage(mapa, 0, 0, c.width, c.height);
      return await new Promise(ok => c.toBlob(b => ok(b || f), f.type === 'image/png' ? 'image/png' : 'image/jpeg', .9));
    } catch (e) { return f; }
  };
  const enBase64 = f => new Promise((ok, mal) => {
    const l = new FileReader();
    l.onload = () => ok(l.result.slice(l.result.indexOf(',') + 1));
    l.onerror = mal;
    l.readAsDataURL(f);
  });
  let archivos = [], direcciones = [];
  const fallar = t => { error.textContent = t; error.hidden = !t; };
  const permitido = f => /^(audio|video|image)\//.test(f.type) && f.type !== 'image/svg+xml';
  const peso = b => b < 1048576 ? `${Math.max(1, Math.round(b / 1024))} KB` : `${(b / 1048576).toFixed(1)} MB`;

  const pintarArchivos = () => {
    direcciones.forEach(URL.revokeObjectURL);
    direcciones = [];
    lista.replaceChildren(...archivos.map((f, n) => {
      const li = document.createElement('li'), s = document.createElement('span'), b = document.createElement('button');
      if (f.type.startsWith('image/')) {
        const img = new Image();
        img.alt = '';
        img.src = URL.createObjectURL(f);
        direcciones.push(img.src);
        li.append(img);
      }
      s.textContent = `${f.name} · ${peso(f.size)}`;
      b.type = 'button';
      b.textContent = 'Quitar';
      b.setAttribute('aria-label', `Quitar ${f.name}`);
      b.addEventListener('click', () => { archivos.splice(n, 1); pintarArchivos(); fallar(''); entrada.focus(); });
      li.append(s, b);
      return li;
    }));
  };
  entrada.addEventListener('change', () => {
    fallar('');
    listo.hidden = true;
    for (const f of entrada.files) {
      if (!permitido(f)) { fallar(`«${f.name}» no es audio, video ni foto.`); continue; }
      if (archivos.length >= MAX_ARCHIVOS) { fallar('Puedes adjuntar hasta 3 archivos.'); break; }
      if (archivos.reduce((s, a) => s + a.size, f.size) > MAX) { fallar(`Con «${f.name}» pasas los 25 MB.`); continue; }
      archivos.push(f);
    }
    entrada.value = '';
    pintarArchivos();
  });
  const contar = () => { cuenta.textContent = `${texto.value.length} de 3000`; };
  texto.addEventListener('input', () => { contar(); fallar(''); listo.hidden = true; });

  const terminos = $('#d-terminos'), aceptoError = $('#acepto-error');
  const obligatorias = $$('[data-obligatoria]'), permisoArchivos = $('#permiso-archivos');
  // Ayuda a que la historia llegue sin datos. Los nombres no se pueden detectar: eso lo revisa el equipo.
  const datoPersonal = t => /\S+@\S+\.\S+/.test(t) ? 'un correo'
    : /(^|\s)@\w{3,}/.test(t) ? 'un usuario de redes'
    : /https?:\/\/|www\./i.test(t) ? 'un enlace'
    : /\d{8,}|\b9\d{2}[ .-]?\d{3}[ .-]?\d{3}\b/.test(t) ? 'un teléfono o documento' : '';
  form.addEventListener('submit', e => {
    e.preventDefault();
    const dato = datoPersonal(texto.value);
    if (dato) {
      fallar(`Tu historia tiene ${dato}. Quítalo para que siga siendo anónima.`);
      texto.focus();
      return;
    }
    if (!texto.value.trim() && !archivos.length) {
      fallar('Escribe tu anécdota.');
      texto.focus();
      return;
    }
    fallar('');
    // Todos los permisos se piden de nuevo, sin marcar, en cada envío.
    [...obligatorias, permisoArchivos].forEach(c => { c.checked = false; });
    $('#fila-archivos').hidden = !archivos.length;
    aceptoError.hidden = true;
    terminos.showModal();
  });
  terminos.addEventListener('change', () => { aceptoError.hidden = true; });

  let codigoActual = '';
  $('#form-terminos').addEventListener('submit', e => {
    e.preventDefault();
    const falta = obligatorias.find(c => !c.checked);
    if (falta) {
      aceptoError.textContent = 'Marca las tres casillas para poder enviar.';
      aceptoError.hidden = false;
      falta.focus();
      return;
    }
    terminos.close();
    mandar();
  });

  const boton = $('button[type=submit]', form), dice = boton.textContent;
  let enviando = false, pendiente = null;
  // Cualquier cambio después de un corte es un envío nuevo; reintentar lo mismo no lo duplica.
  const soltar = () => { if (pendiente && !pendiente.codigo) pendiente = null; };
  form.addEventListener('input', soltar);
  entrada.addEventListener('change', soltar);

  addEventListener('beforeunload', e => { if (enviando) e.preventDefault(); });

  const mandar = async () => {
    if (enviando || !RECEPTOR) return;
    const sinPermiso = archivos.length && !permisoArchivos.checked;
    enviando = boton.disabled = true;
    form.setAttribute('aria-busy', 'true');
    const lote = archivos.slice();
    try {
      boton.textContent = 'Enviando…';
      pendiente ||= { idEnvio: crypto.randomUUID() };
      const pedido = {
        accion: 'enviar', idEnvio: pendiente.idEnvio, web: $('#an-web').value, version: form.dataset.reglas,
        texto: texto.value, archivos: lote.length,
        mayor: $('#mayor').checked, reglas: $('#acepto').checked, privacidad: $('#privacidad').checked, publicos: permisoArchivos.checked
      };
      let r = await pedir(pedido);
      if (r.corte) r = await pedir(pedido); // mismo idEnvio: el servidor devuelve el mismo código
      if (!r.ok) { fallar(r.error); return; }
      pendiente.codigo = r.codigo;
      let perdidos = 0;
      for (const [n, f] of lote.entries()) {
        boton.textContent = `Enviando archivo ${n + 1} de ${lote.length}…`;
        const pedido = { accion: 'archivo', ficha: r.ficha, numero: n + 1, datos: await enBase64(await sinDatosOcultos(f)) };
        let s = await pedir(pedido);
        if (s.corte) s = await pedir(pedido); // un reintento; el servidor no guarda dos veces el mismo
        if (!s.ok) perdidos++;
      }
      pendiente = null;
      terminar(r.codigo, perdidos
        ? `Tu anécdota llegó, pero ${perdidos === 1 ? 'un archivo no se pudo subir' : perdidos + ' archivos no se pudieron subir'}.`
        : 'Tu anécdota llegó.' + (sinPermiso ? ' Tus archivos quedan solo para revisión privada.' : ''));
    } catch (e) {
      fallar('No pudimos enviarlo. Inténtalo otra vez.');
    } finally {
      enviando = boton.disabled = false;
      boton.textContent = dice;
      form.removeAttribute('aria-busy');
    }
  };
  const terminar = (codigo, mensaje) => {
    form.reset();
    archivos = [];
    pintarArchivos();
    contar();
    codigoActual = codigo;
    $('#codigo').textContent = codigo;
    listo.textContent = mensaje;
    listo.hidden = false;
    $('#d-codigo').showModal();
  };
  $('#copiar-codigo').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(codigoActual); avisarEn($('#copiar-codigo'), 'Código copiado'); }
    catch (e) { getSelection().selectAllChildren($('#codigo')); avisarEn($('#copiar-codigo'), 'Selecciónalo y cópialo'); }
  });
  const avisarEn = (boton, dice) => {
    boton.textContent = dice;
    setTimeout(() => { boton.textContent = 'Copiar código'; }, 2500);
  };
  $('#codigo-inicio').addEventListener('click', () => {
    $('#d-codigo').close();
    scrollTo({ top: 0, behavior: quieto.matches ? 'auto' : 'smooth' });
  });

  /* ---------- Retiro con código ---------- */
  const retiro = $('#d-retiro'), campoRetiro = $('#retiro-codigo'), retiroError = $('#retiro-error'), retiroListo = $('#retiro-listo');
  $('#abrir-retiro').addEventListener('click', () => {
    campoRetiro.value = '';
    retiroError.hidden = retiroListo.hidden = true;
    retiro.showModal();
  });
  $('#form-retiro').addEventListener('submit', async e => {
    e.preventDefault();
    const puesto = campoRetiro.value.trim().toUpperCase();
    if (RECEPTOR && puesto) {
      const b = $('#form-retiro [type=submit]');
      if (b.disabled) return;
      b.disabled = true;
      retiroError.hidden = retiroListo.hidden = true;
      const r = await pedir({ accion: 'retirar', codigo: puesto });
      b.disabled = false;
      (r.ok ? retiroListo : retiroError).hidden = false;
      if (!r.ok) retiroError.textContent = r.error;
      else retiroListo.textContent = r.estado === 'revision'
        ? 'Recibimos tu pedido. Tu anécdota ya se publicó, así que el equipo la revisará.'
        : 'Listo. Retiramos tu anécdota y tus archivos.';
      return;
    }
    retiroListo.hidden = true;
    retiroError.hidden = false;
    retiroError.textContent = 'Escribe tu código.';
  });
  $('#ver-reglas').addEventListener('click', () => $('#d-reglas').showModal());
  $$('dialog').forEach(d => {
    $$('[data-cerrar]', d).forEach(b => b.addEventListener('click', () => d.close()));
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
  });
}

/* La guía es opcional. No modifica el relato ni los datos del envío. */
(async function iniciarIdeas() {
  const panel = document.getElementById('ideas');
  if (!panel || panel.closest('form').hidden) return;
  const semana = panel.querySelector('#idea-semana');
  const libre = panel.querySelector('#idea-libre');
  const otra = panel.querySelector('#idea-otra');
  const pregunta = panel.querySelector('#idea-pregunta');
  const pista = panel.querySelector('#idea-pista');
  const ideas = [
    '¿Qué fue lo más absurdo que te pasó en clase?',
    '¿Cuál fue tu encuentro más incómodo con tu ex?',
    '¿Qué plan con tus patas salió al revés?',
    '¿Qué diste por perdido y apareció donde menos pensabas?'
  ];
  let indice = -1;
  let tema;
  function mostrar(semanal) {
    semana.setAttribute('aria-pressed', String(semanal));
    libre.setAttribute('aria-pressed', String(!semanal));
    otra.hidden = semanal;
    pregunta.textContent = semanal ? tema.pregunta : ideas[indice] || 'Cuenta lo que quieras';
    pista.textContent = semanal && typeof tema.pista === 'string' ? tema.pista : '';
    pista.hidden = !pista.textContent;
  }
  otra.onclick = () => {
    indice = (indice + 1) % ideas.length;
    otra.textContent = 'Dame otra idea';
    mostrar(false);
  };
  semana.onclick = () => mostrar(true);
  libre.onclick = () => mostrar(false);
  panel.hidden = false;
  try {
    const respuesta = await fetch('data/tema-semana.json', {cache:'no-cache'});
    if (!respuesta.ok) return;
    const datos = await respuesta.json();
    const fecha = new Intl.DateTimeFormat('sv-SE', {timeZone:'America/Lima',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    tema = datos.semanas.find(s => s.desde <= fecha && fecha <= s.hasta &&
      typeof s.pregunta === 'string' && s.pregunta.trim());
    if (!tema) return;
    semana.parentElement.hidden = false;
    if (indice === -1 && !panel.closest('form').matches(':focus-within') &&
        !document.getElementById('an-texto').value) mostrar(true);
  } catch {
    // Si falla el calendario, la opción libre sigue disponible.
  }
})();
