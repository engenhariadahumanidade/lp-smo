// UTMs do anúncio seguem até o checkout da Hotmart; src diz qual botão vendeu
(() => {
  const q = new URLSearchParams(location.search);
  document.querySelectorAll('a.comprar').forEach(a => {
    const u = new URL(a.href);
    q.forEach((v, k) => { if (k.startsWith('utm_')) u.searchParams.set(k, v); });
    u.searchParams.set('src', ['lpsmo', q.get('utm_source'), q.get('utm_content'), a.dataset.pos].filter(Boolean).join('-'));
    a.href = u.toString();
  });
})();

// "Ver o investimento": nome + WhatsApp → Lead no ManyClone (fluxo de WhatsApp, venda 1 a 1) → checkout da Hotmart já preenchido.
// O preço não aparece na página: a pessoa vê valor e condições direto no checkout.
(() => {
  const dlg = document.querySelector('dialog.fm');
  const pagar = document.querySelector('.fm-pagar'); // link escondido: o t.js pega o clique (InitiateCheckout + xcod/UTMs)
  if (!dlg || !dlg.showModal || !pagar) return;
  const f = dlg.querySelector('.fm-p1'), nome = f.elements.nome, whats = f.elements.whats;
  const btn = f.querySelector('[data-enviar]'), msg = f.querySelector('.fm-erro'), rotulo = btn.textContent;
  const base = pagar.href; // já com UTMs/src (bloco de cima)
  const p2 = dlg.querySelector('.fm-p2');
  let indo = false;
  // celular/fixo do Brasil → "55" + DDD + número; senão null
  const validar = s => {
    let d = s.replace(/\D/g, '');
    if (d.length >= 12 && d.startsWith('55')) d = d.slice(2);
    d = d.replace(/^0/, '');
    const ddd = Number(d.slice(0, 2));
    if (ddd < 11 || (d.length !== 10 && d.length !== 11) || (d.length === 11 && d[2] !== '9')) return null;
    return '55' + d;
  };
  const mascara = s => {
    const d = s.replace(/\D/g, '').replace(/^55(?=\d{10,})/, '').replace(/^0/, '').slice(0, 11);
    if (d.length <= 2) return d ? `(${d}` : '';
    const c = d.slice(2), k = d.length === 11 ? 5 : 4;
    return c.length > k ? `(${d.slice(0, 2)}) ${c.slice(0, k)}-${c.slice(k)}` : `(${d.slice(0, 2)}) ${c}`;
  };
  whats.addEventListener('input', () => { whats.value = mascara(whats.value); whats.removeAttribute('aria-invalid'); msg.textContent = ''; });

  const irPagar = (n, ph) => {
    window.mcValor = 1309; // valor do InitiateCheckout (o t.js lê no clique)
    const u = new URL(base);
    if (n) u.searchParams.set('name', n);
    u.searchParams.set('phoneac', ph.slice(2, 4)); u.searchParams.set('phonenumber', ph.slice(4));
    pagar.href = u.toString();
    setTimeout(() => pagar.click(), 150); // dá tempo do sendBeacon do Lead sair
    return u;
  };

  document.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a.quero');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    try { const g = JSON.parse(localStorage.getItem('smo_form') || 'null'); if (g && !whats.value) { nome.value = g.nome || ''; whats.value = g.whats || ''; } } catch { /* sem storage */ }
    indo = false; btn.disabled = false; btn.textContent = rotulo; msg.textContent = ''; f.hidden = false; p2.hidden = true;
    dlg.showModal();
    (nome.value ? whats : nome).focus();
  });
  dlg.querySelectorAll('[data-fechar]').forEach(x => x.addEventListener('click', () => dlg.close()));
  dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); // toque fora fecha

  f.addEventListener('submit', e => {
    e.preventDefault();
    if (indo) return;
    const ph = validar(whats.value), n = nome.value.trim().replace(/\s+/g, ' ').slice(0, 80);
    if (!ph) { msg.textContent = 'Opa, confere o número com DDD? 🙂'; whats.setAttribute('aria-invalid', 'true'); whats.focus(); return; }
    indo = true; btn.disabled = true; btn.textContent = 'Enviando…';
    try { localStorage.setItem('smo_form', JSON.stringify({ nome: n, whats: whats.value })); } catch { /* ok */ }
    const u = new URL(base);
    if (n) u.searchParams.set('name', n);
    u.searchParams.set('phoneac', ph.slice(2, 4)); u.searchParams.set('phonenumber', ph.slice(4));
    const retomar = new URL(u); retomar.searchParams.set('src', 'recuperacao'); // link que o WhatsApp manda
    try { window.mcRastreio && window.mcRastreio.evento('Lead', { nome: n || undefined, ph: '+' + ph, retomar: retomar.toString() }); } catch { /* rastreio nunca bloqueia */ }
    // passo 2: entrega o guia na hora (o WhatsApp leva ~15 min) e deixa o checkout como escolha, não como surpresa
    f.hidden = true; p2.hidden = false;
    p2.querySelector('[data-nome]').textContent = n ? ', ' + n.split(' ')[0] : '';
    p2.querySelector('[data-condicoes]').onclick = () => irPagar(n, ph);
    p2.querySelector('.fm-guia').focus();
  });
  // voltou do checkout pelo "voltar": destrava
  addEventListener('pageshow', e => { if (e.persisted) { indo = false; btn.disabled = false; btn.textContent = rotulo; } });
})();

// botão fixo do celular: some no topo e onde já há oferta na tela
(() => {
  const fixo = document.querySelector('.fixo');
  if (!fixo || !('IntersectionObserver' in window)) return;
  const vis = new Set();
  const io = new IntersectionObserver(es => {
    es.forEach(e => e.isIntersecting ? vis.add(e.target) : vis.delete(e.target));
    fixo.classList.toggle('oculto', vis.size > 0);
  });
  document.querySelectorAll('.hero, .oferta, .final, .rodape').forEach(a => io.observe(a));
})();

// Visita e clique em comprar: o script do ManyClone (t.js) dispara. Aqui só o clique no WhatsApp (Contact, só navegador).
(() => {
  const fb = (...a) => { try { window.fbq && window.fbq(...a); } catch { /* bloqueador */ } };
  document.querySelectorAll('a[href*="wa.me"]').forEach(a => a.addEventListener('click', () => fb('track', 'Contact')));
})();

// matriz de risco do PGR (1ª tela), em ciclo: riscos no vermelho com nome -> as células acalmam e os nomes viram as
// ações do Facilitador -> volta. A legenda diz em palavras o que está acontecendo.
(() => {
  const m = document.getElementById('matriz'), leg = document.getElementById('matriz-fase');
  if (!m) return;
  const cor = ['#3d5bd9', '#2f6fd9', '#f5a524', '#ff7a59', '#ff4d6d'], cel = [];
  for (let l = 0; l < 5; l++) for (let c = 0; c < 5; c++) {
    const g = (4 - l) + c, i = document.createElement('i');
    i.dataset.risco = cor[Math.min(4, Math.floor(g / 2))];
    i.dataset.calma = g >= 6 ? '#22d3ee' : g >= 4 ? '#2a4cc4' : '#1a2a78';
    i.dataset.g = g; i.style.background = i.dataset.risco; m.append(i); cel.push(i);
  }
  const NOMES = [['Sobrecarga', 'Roda Estruturada', 0, 4], ['Assédio', 'Escuta', 0, 3], ['Metas abusivas', 'Plano de ação', 1, 4], ['Conflito', 'Reavaliação 90 dias', 1, 3]];
  const rot = NOMES.map(([r, a, l, c]) => { const i = cel[l * 5 + c]; i.classList.add('rot'); i.textContent = r; return { i, r, a }; });
  const fase = (t) => { if (leg) leg.textContent = t; };
  fase('Sem gestão: os riscos ficam no vermelho');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return; // sem movimento: fica o estado de risco, com a legenda
  const ordem = [...cel].sort((a, b) => b.dataset.g - a.dataset.g);
  const acalmar = () => {
    fase('Com o Facilitador: as ações acalmam o mapa');
    ordem.forEach((i, k) => setTimeout(() => { i.style.background = i.dataset.calma; }, k * 70));
    rot.forEach(({ i, a }, k) => setTimeout(() => { i.textContent = a; i.classList.add('calmo'); }, 300 + k * 140));
  };
  const voltar = () => {
    fase('Sem gestão: os riscos ficam no vermelho');
    [...ordem].reverse().forEach((i, k) => setTimeout(() => { i.style.background = i.dataset.risco; }, k * 40));
    rot.forEach(({ i, r }) => { i.textContent = r; i.classList.remove('calmo'); });
  };
  const ciclo = () => { acalmar(); setTimeout(voltar, 5200); };
  setTimeout(() => { ciclo(); setInterval(ciclo, 10000); }, 2600);
})();

// ---------- movimento da página (tudo respeita "reduzir movimento"; sem script, o conteúdo aparece normal) ----------
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

// vídeo do prédio (1,2 MB) só baixa perto da tela: no celular vindo do Stories, a 1ª tela não disputa a rede com ele
document.querySelectorAll('video[data-src]').forEach(v => {
  if (calmo || !('IntersectionObserver' in window)) return; // fica a imagem de capa
  const io = new IntersectionObserver(es => {
    if (!es[0].isIntersecting) return;
    io.disconnect(); v.src = v.dataset.src; v.play().catch(() => {});
  }, { rootMargin: '300px 0px' });
  io.observe(v);
});

if (!calmo && 'IntersectionObserver' in window) {
  document.documentElement.classList.add('js');

  // entradas em sequência por seção: título, texto, imagem (uma vez só)
  document.querySelectorAll('main section, .foto-cheia').forEach(sec => {
    if (sec.classList.contains('hero') || sec.classList.contains('selos')) return;
    sec.querySelectorAll('h2, h3, .intro, p, blockquote, figure, img, video, .dados-grid li, .check li, details, .fbo-sim, .fbo-nao, .comercial, .garantia, .botao')
      .forEach((e, k) => { if (!e.closest('.rev')) { e.classList.add('rev'); e.style.setProperty('--d', Math.min(k, 8) * 0.07 + 's'); } });
  });
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('in'); io.unobserve(e.target);
    if (e.target.dataset.conta) conta(e.target);
  }), { rootMargin: '0px 0px -12% 0px' });
  document.querySelectorAll('.rev').forEach(e => io.observe(e));

  // números grandes contam ao aparecer (mantém o texto em volta: "12 bilhões", "£ 4,70 de volta")
  const conta = el => {
    const alvo = el.firstChild, txt = alvo.textContent, m = txt.match(/\d[\d.,]*/);
    if (!m) return;
    const bruto = m[0], dec = bruto.includes(',') ? bruto.split(',')[1].length : 0;
    const fimN = parseFloat(bruto.replace(/\./g, '').replace(',', '.')), t0 = performance.now(), dur = 1400;
    const fmt = n => n.toLocaleString('pt-BR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
    const passo = now => {
      const p = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - p, 3);
      alvo.textContent = txt.replace(bruto, fmt(fimN * e));
      if (p < 1) requestAnimationFrame(passo); else alvo.textContent = txt;
    };
    requestAnimationFrame(passo);
  };
  document.querySelectorAll('.dado-num, .dados-grid strong').forEach(e => {
    e.dataset.conta = '1';
    if (!e.classList.contains('rev')) { e.classList.add('rev'); io.observe(e); }
  });

  // fotos grandes: zoom lento ligado à rolagem (1,12 -> 1,0 enquanto passam pela tela)
  const fotos = [...document.querySelectorAll('.foto-cheia img, .campo-foto img')];
  let pend = false;
  const zoom = () => {
    pend = false;
    fotos.forEach(i => {
      const r = i.parentElement.getBoundingClientRect(), p = Math.min(1, Math.max(0, (innerHeight - r.top) / (innerHeight + r.height)));
      i.style.setProperty('--z', (1.12 - 0.12 * p).toFixed(4));
    });
  };
  addEventListener('scroll', () => { if (!pend) { pend = true; requestAnimationFrame(zoom); } }, { passive: true });
  zoom();
}
