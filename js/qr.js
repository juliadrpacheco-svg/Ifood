// Gerador mínimo de QR Code: versões 3 a 5, correção L, modo byte, máscara 0. Até 106 caracteres ASCII.
(() => {
  const VERSOES = [[29, 55, 15], [33, 80, 20], [37, 108, 26]]; // [lado, bytes de dados, bytes de correção]

  function mul(a, b) {
    let z = 0;
    for (let i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11d); z ^= ((b >>> i) & 1) * a; }
    return z;
  }
  function correcao(dados, EC) {
    const div = Array(EC).fill(0);
    div[EC - 1] = 1;
    let raiz = 1;
    for (let i = 0; i < EC; i++) {
      for (let j = 0; j < EC; j++) { div[j] = mul(div[j], raiz); if (j + 1 < EC) div[j] ^= div[j + 1]; }
      raiz = mul(raiz, 2);
    }
    const res = Array(EC).fill(0);
    for (const b of dados) {
      const f = b ^ res.shift();
      res.push(0);
      div.forEach((c, i) => { res[i] ^= mul(c, f); });
    }
    return res;
  }

  function matriz(texto) {
    const versao = VERSOES.find(([, n]) => texto.length <= n - 2);
    if (!versao || /[^\x20-\x7e]/.test(texto)) throw new Error('Texto inválido para o QR Code.');
    const [N, DADOS, EC] = versao;
    let bits = '0100' + texto.length.toString(2).padStart(8, '0') + [...texto].map((c) => c.charCodeAt(0).toString(2).padStart(8, '0')).join('') + '0000';
    const bytes = bits.match(/.{8}/g).map((b) => parseInt(b, 2));
    for (let p = 0xec; bytes.length < DADOS; p ^= 0xec ^ 0x11) bytes.push(p);
    bits = [...bytes, ...correcao(bytes, EC)].map((b) => b.toString(2).padStart(8, '0')).join('');

    const m = Array.from({ length: N }, () => Array(N).fill(null)); // m[y][x]; null = área de dados
    const set = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) m[y][x] = Boolean(v); };
    for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) {
      for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
        const d = Math.max(Math.abs(dx), Math.abs(dy));
        set(cx + dx, cy + dy, d !== 2 && d !== 4);
      }
    }
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(N - 7 + dx, N - 7 + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    const f = (i) => (0x77c4 >>> i) & 1; // formato: nível L, máscara 0
    for (let i = 0; i <= 5; i++) set(8, i, f(i));
    set(8, 7, f(6)); set(8, 8, f(7)); set(7, 8, f(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, f(i));
    for (let i = 0; i < 8; i++) set(N - 1 - i, 8, f(i));
    for (let i = 8; i < 15; i++) set(8, N - 15 + i, f(i));
    set(8, N - 8, 1);

    let k = 0;
    for (let dir = N - 1; dir >= 1; dir -= 2) {
      if (dir === 6) dir = 5;
      for (let v = 0; v < N; v++) for (let j = 0; j < 2; j++) {
        const x = dir - j;
        const y = ((dir + 1) & 2) === 0 ? N - 1 - v : v;
        if (m[y][x] === null) m[y][x] = (bits[k++] === '1') !== ((x + y) % 2 === 0);
      }
    }
    return m;
  }

  function svg(texto, rotulo = 'QR Code de demonstração') {
    const m = matriz(texto), t = m.length + 8;
    const d = m.flatMap((l, y) => l.map((v, x) => (v ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('');
    return `<svg class="qr" viewBox="0 0 ${t} ${t}" role="img" aria-label="${rotulo}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${t}v${t}H0z"/><path d="${d}"/></svg>`;
  }
  globalThis.QR = { matriz, svg };
})();
