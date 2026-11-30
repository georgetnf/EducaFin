/*
 * app.js - Telas de conteúdo, simuladores, ajustes e roteamento do EducaFin.
 * As telas do orçamento ficam em orcamento.js e as de dados em dados.js.
 */
(function () {
  "use strict";

  const CORES = [
    { nome: "Azul", hex: "#0d47a1" },
    { nome: "Verde", hex: "#1b5e20" },
    { nome: "Roxo", hex: "#6a1b9a" },
    { nome: "Vermelho", hex: "#b71c1c" },
    { nome: "Laranja", hex: "#bf360c" },
  ];
  const TAXAS_EXEMPLO = { Poupança: 0.6, CDB: 0.9, LCI: 0.8, LCA: 0.8, "Ações (cenário)": 1.0 };
  const AVISO =
    "Conteúdo educativo. O EducaFin não faz recomendação de investimento nem representa nenhuma instituição financeira. As taxas são hipóteses de exemplo que você pode alterar. Rentabilidade passada não garante resultado futuro.";

  let modulos = [];
  let sobre = { proposito: "", aviso: "", fontes: [] };
  const { esc, moeda, mostrar } = EF;
  const tela = EF.tela;
  const num = Calc.paraNumero;
  const salvar = () => EF.salvar();

  // RF11 e RF12: aplica tema, cor e tamanho de fonte
  function aplicarPrefs() {
    const p = EF.estado.prefs;
    document.documentElement.dataset.tema = p.tema;
    document.documentElement.style.setProperty("--cor-primaria", p.corPrimaria);
    document.documentElement.style.fontSize = p.tamanhoFonte + "%";
  }

  // Capa responsiva: o navegador escolhe 480, 800 ou 1200 px conforme a tela
  function capa(m, preguicoso) {
    const b = m.imagem;
    return `<img class="capa" src="${b}-800.webp" srcset="${b}-480.webp 480w, ${b}-800.webp 800w, ${b}-1200.webp 1200w"
      sizes="(max-width: 720px) 100vw, 720px" width="1200" height="600" alt="${esc(m.alt)}" decoding="async"${preguicoso ? ' loading="lazy"' : ""}>`;
  }

  // Vídeo de abertura de cada módulo (arquivos em www/videos, funcionam offline).
  // O módulo que não estiver nesta lista simplesmente não mostra player.
  const VIDEOS = {
    m1: "videos/modulo1_720p.mp4",
    m2: "videos/modulo2_720p.mp4",
    m3: "videos/modulo3_720p.mp4",
    m4: "videos/modulo4_720p.mp4",
  };

  // Cartão recolhível "Vídeo do Módulo": começa fechado e só mostra o player ao expandir.
  function videoModulo(m) {
    const v = VIDEOS[m.id];
    if (!v) return "";
    return `<details class="cartao video-cartao" data-video>
      <summary>
        <span class="video-textos"><strong>Vídeo do Módulo</strong>
        <span class="suave">Assista a um resumo animado deste módulo (cerca de 1 min).</span></span>
        <span class="video-seta" aria-hidden="true"></span>
      </summary>
      <video class="video-modulo" controls playsinline preload="metadata"
        src="${v}#t=0.1" aria-label="Vídeo do módulo ${m.ordem}: ${esc(m.titulo)}">Seu dispositivo não consegue reproduzir este vídeo.</video>
    </details>`;
  }

  // RF01, RF05: tela inicial com módulos e progresso
  function telaInicio() {
    const concluidas = EF.estado.concluidas;
    const total = Calc.progressoTotal(modulos, concluidas);
    const cards = modulos
      .map((m) => {
        const pct = Calc.progressoModulo(m, concluidas);
        return `<a class="cartao" href="#/modulo/${m.id}">
          ${capa(m, true)}
          <strong>${esc(m.titulo)}</strong>
          <div class="suave">${esc(m.resumo)}</div>
          <div class="barra" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso do módulo"><span style="width:${pct}%"></span></div>
          <div class="suave">${pct}% concluído</div>
        </a>`;
      })
      .join("");
    mostrar(
      "EducaFin",
      `<h2>Seu progresso geral: ${total}%</h2>
       <div class="barra" role="progressbar" aria-valuenow="${total}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso total"><span style="width:${total}%"></span></div>
       <h3>Módulos</h3>${cards}`,
      false
    );
  }

  function telaModulo(id) {
    const m = modulos.find((x) => x.id === id);
    if (!m) return telaInicio();
    const lista = m.licoes
      .map((l) => {
        const ok = EF.estado.concluidas.includes(l.id);
        return `<a class="cartao" href="#/licao/${l.id}"><strong>${esc(l.id)} &middot; ${esc(l.titulo)}</strong>
          <div class="suave">${ok ? "&#10003; Concluída" : "Não concluída"} &middot; ${EF.estado.quiz[l.id] === undefined ? "quiz não feito" : "quiz: " + EF.estado.quiz[l.id] + " de " + l.quiz.length} &middot; cerca de ${l.minutos} min</div></a>`;
      })
      .join("");
    mostrar(
      "Módulo " + m.ordem,
      `${capa(m, false)}
       <h2>${esc(m.titulo)}</h2>
       ${m.avisoEducativo ? `<div class="aviso" role="note"><p>${AVISO}</p></div>` : ""}
       <div class="cartao"><strong>Meta do módulo</strong><p>${esc(m.meta)}</p></div>
       ${videoModulo(m)}
       ${lista}
       <div class="cartao"><strong>Revisão e avaliação do módulo</strong><p>${esc(m.revisao)}</p></div>`,
      true
    );
    // Ao fechar o cartão, pausa o vídeo
    document.querySelectorAll("details[data-video]").forEach((d) => {
      d.addEventListener("toggle", () => {
        const vd = d.querySelector("video");
        if (!d.open && vd) vd.pause();
      });
    });
  }

  // RF03, RF04: lição com texto + imagem e botão de conclusão
  function telaLicao(id) {
    const m = modulos.find((x) => x.licoes.some((l) => l.id === id));
    if (!m) return telaInicio();
    const l = m.licoes.find((x) => x.id === id);
    const ok = EF.estado.concluidas.includes(id);
    mostrar(
      "Lição " + l.id,
      `<div class="cartao">${capa(m, false)}
        <h2>${esc(l.titulo)}</h2><p class="suave">Cerca de ${l.minutos} min de leitura</p>
        ${l.paragrafos.map((p) => `<p>${esc(p)}</p>`).join("")}</div>
       ${m.avisoEducativo ? `<div class="aviso" role="note"><p>${AVISO}</p></div>` : ""}
       <div class="cartao destaque"><strong>Exemplo explicado</strong><p>${esc(l.exemplo)}</p></div>
       <div class="aviso"><strong>Atenção</strong><p>${esc(l.atencao)}</p></div>
       <div class="aviso"><strong>Ideia principal</strong><p>${esc(l.ideiaPrincipal)}</p></div>
       <section class="cartao" aria-labelledby="quiz-tit"><h3 id="quiz-tit">Quiz da lição</h3><div id="quiz"></div></section>
       <button class="btn" id="btn-concluir">${ok ? "Desmarcar como concluída" : "Marcar como concluída"}</button>`,
      true
    );
    montarQuiz(l);
    document.getElementById("btn-concluir").onclick = () => {
      const e = EF.estado;
      const jaConcluida = e.concluidas.includes(id); // pode ter mudado ao concluir o quiz
      e.concluidas = jaConcluida ? e.concluidas.filter((x) => x !== id) : e.concluidas.concat(id);
      salvar();
      location.hash = "#/modulo/" + m.id;
    };
  }

  // RF03: quiz de múltipla escolha com explicação; guarda a melhor nota e conclui a lição com 2/3 ou mais
  function montarQuiz(l) {
    const caixa = document.getElementById("quiz");
    const respostas = l.quiz.map(() => null);
    const desenha = () => {
      const r = Calc.pontuarQuiz(l.quiz, respostas);
      caixa.innerHTML =
        l.quiz
          .map((q, i) => {
            const feita = respostas[i] !== null;
            return `<fieldset class="pergunta"><legend><span class="suave">Pergunta ${i + 1} de ${l.quiz.length}</span><br>${esc(q.pergunta)}</legend>
              ${q.opcoes
                .map((o, k) => {
                  const marcada = respostas[i] === k;
                  const cls = feita ? (k === q.correta ? " certa" : marcada ? " errada" : "") : "";
                  const rotulo = feita ? (k === q.correta ? " (resposta correta)" : marcada ? " (sua resposta, incorreta)" : "") : "";
                  return `<label class="opcao${cls}"><input type="radio" name="q${i}" value="${k}"${marcada ? " checked" : ""}${feita ? " disabled" : ""}> <span>${esc(o)}${rotulo}</span></label>`;
                })
                .join("")}
              <div class="explica" role="status">${feita ? `<strong>${respostas[i] === q.correta ? "Correto!" : "Não foi dessa vez."}</strong> ${esc(q.explicacao)}` : ""}</div></fieldset>`;
          })
          .join("") +
        (r.completo
          ? `<div class="aviso" role="status"><strong>Você acertou ${r.acertos} de ${r.total}.</strong> ${r.acertos >= 2 ? "A lição foi marcada como concluída." : "Releia o texto e tente de novo."}</div><button type="button" class="btn sec" id="quiz-refazer">Refazer o quiz</button>`
          : "");
      caixa.querySelectorAll("input[type=radio]").forEach((inp) => {
        inp.onchange = () => {
          respostas[Number(inp.name.slice(1))] = Number(inp.value);
          const res = Calc.pontuarQuiz(l.quiz, respostas);
          if (res.completo) {
            const e = EF.estado;
            e.quiz[l.id] = Math.max(e.quiz[l.id] || 0, res.acertos);
            if (res.acertos >= 2 && !e.concluidas.includes(l.id)) {
              e.concluidas.push(l.id);
              document.getElementById("btn-concluir").textContent = "Desmarcar como concluída";
            }
            salvar();
          }
          desenha();
          if (res.completo) caixa.querySelector(".aviso").scrollIntoView({ block: "nearest" });
        };
      });
      const refazer = document.getElementById("quiz-refazer");
      if (refazer) refazer.onclick = () => { respostas.fill(null); desenha(); caixa.scrollIntoView(); };
    };
    desenha();
  }

  // RF08, RF09: simulador de dívidas
  function telaDividas() {
    mostrar(
      "Simulador de dívidas",
      `<form class="cartao" id="form-div">
        <label for="d-val">Valor devido (R$)</label><input id="d-val" inputmode="decimal" required>
        <label for="d-taxa">Taxa de juros ao mês (%)</label><input id="d-taxa" inputmode="decimal" required>
        <label for="d-par">Número de parcelas</label><input id="d-par" inputmode="numeric" required>
        <p id="d-erro" class="negativo" role="alert"></p>
        <button class="btn" type="submit">Simular</button>
       </form><div id="d-res" aria-live="polite"></div>`,
      false
    );
    document.getElementById("form-div").onsubmit = (e) => {
      e.preventDefault();
      const s = Calc.simularDivida(num(document.getElementById("d-val").value), num(document.getElementById("d-taxa").value), parseInt(document.getElementById("d-par").value, 10));
      if (!s) {
        document.getElementById("d-erro").textContent = "Confira os valores: valor e parcelas devem ser maiores que zero.";
        document.getElementById("d-res").innerHTML = "";
        return;
      }
      document.getElementById("d-erro").textContent = "";
      document.getElementById("d-res").innerHTML = `<div class="cartao">
        <p>Parcela mensal: <strong>${moeda(s.parcela)}</strong></p>
        <p>Total pago: <strong>${moeda(s.total)}</strong></p>
        <p>Juros pagos: <span class="negativo">${moeda(s.juros)}</span></p></div>
        <div class="aviso"><strong>Estratégia sugerida</strong><p>${esc(Calc.sugerirEstrategia(s))}</p></div>`;
    };
  }

  // RF10, RF15: comparador de investimentos com aviso educativo
  function telaInvest() {
    const campos = Object.keys(TAXAS_EXEMPLO)
      .map((t, i) => `<label for="i-t${i}">${esc(t)}: taxa ao mês (%)</label><input id="i-t${i}" inputmode="decimal" value="${TAXAS_EXEMPLO[t]}">`)
      .join("");
    mostrar(
      "Simulador de investimentos",
      `<div class="aviso" role="note"><strong>Aviso</strong><p>${AVISO}</p></div>
       <form class="cartao" id="form-inv">
        <label for="i-val">Valor inicial (R$)</label><input id="i-val" inputmode="decimal" required>
        <label for="i-mes">Prazo (meses)</label><input id="i-mes" inputmode="numeric" required>
        ${campos}
        <p id="i-erro" class="negativo" role="alert"></p>
        <button class="btn" type="submit">Comparar</button>
       </form><div id="i-res" aria-live="polite"></div>`,
      false
    );
    document.getElementById("form-inv").onsubmit = (e) => {
      e.preventDefault();
      const valor = num(document.getElementById("i-val").value);
      const meses = parseInt(document.getElementById("i-mes").value, 10);
      const nomes = Object.keys(TAXAS_EXEMPLO);
      const linhas = nomes.map((t, i) => Calc.simularInvestimento(t.startsWith("Ações") ? "Ações" : t, valor, num(document.getElementById("i-t" + i).value), meses));
      if (linhas.some((x) => !x)) {
        document.getElementById("i-erro").textContent = "Informe valor e prazo maiores que zero.";
        return;
      }
      document.getElementById("i-erro").textContent = "";
      document.getElementById("i-res").innerHTML = `<div class="cartao"><h3>Resultado estimado</h3><ul class="itens">${linhas
        .map((r, i) => `<li><span>${esc(nomes[i])}</span><span>${moeda(r.liquido)}</span></li>`)
        .join("")}</ul><p class="suave">Valores líquidos estimados. Apenas o CDB teve Imposto de Renda regressivo aplicado.</p></div>
        <div class="aviso" role="note"><p>${AVISO}</p></div>`;
    };
  }

  // RF11, RF12: personalização, mais acesso a categorias, backup e informações do app
  function telaConfig() {
    const p = EF.estado.prefs;
    const botoes = CORES.map((c) => `<button type="button" data-cor="${c.hex}" style="background:${c.hex}" aria-label="${c.nome}" aria-pressed="${p.corPrimaria === c.hex}"></button>`).join("");
    mostrar(
      "Ajustes",
      `<div class="cartao"><label for="c-tema">Tema</label>
        <select id="c-tema"><option value="claro">Claro</option><option value="escuro">Escuro</option></select>
        <label>Cor principal</label><div class="cores">${botoes}</div>
        <label for="c-fonte">Tamanho do texto: <span id="c-fonte-val">${p.tamanhoFonte}</span>%</label>
        <input id="c-fonte" type="range" min="80" max="150" step="10" value="${p.tamanhoFonte}"></div>
       <a class="cartao conta" href="#/categorias"><span><strong>Categorias</strong><br><span class="suave">Crie e edite categorias do orçamento</span></span><span aria-hidden="true">&#8250;</span></a>
       <a class="cartao conta" href="#/backup"><span><strong>Backup e dados de exemplo</strong><br><span class="suave">Exportar, importar ou conhecer o app com dados fictícios</span></span><span aria-hidden="true">&#8250;</span></a>
       <div class="cartao"><h3>Sobre o conteúdo</h3><p>${esc(sobre.proposito)}</p><p>${esc(sobre.aviso)}</p>
        <strong>Fontes de referência</strong><ul>${sobre.fontes.map((f) => `<li>${esc(f)}</li>`).join("")}</ul></div>
       <div class="cartao"><h3>Privacidade</h3><p class="suave">O EducaFin não pede cadastro e não envia dados para a internet. Tudo fica salvo apenas neste aparelho. Versão 1.1.0.</p>
        <button class="btn perigo" id="btn-limpar">Apagar meus dados</button></div>`,
      false
    );
    document.getElementById("c-tema").value = p.tema;
    document.getElementById("c-tema").onchange = (e) => { p.tema = e.target.value; salvar(); aplicarPrefs(); };
    document.getElementById("c-fonte").oninput = (e) => {
      p.tamanhoFonte = parseInt(e.target.value, 10);
      document.getElementById("c-fonte-val").textContent = p.tamanhoFonte;
      salvar(); aplicarPrefs();
    };
    tela.querySelectorAll("[data-cor]").forEach((bt) => {
      bt.onclick = () => { p.corPrimaria = bt.dataset.cor; salvar(); aplicarPrefs(); telaConfig(); };
    });
    document.getElementById("btn-limpar").onclick = () => {
      if (confirm("Apagar progresso, orçamento e preferências?")) {
        EF.estado = Storage.migrar(null); salvar(); aplicarPrefs(); telaConfig();
      }
    };
  }

  // Roteador simples baseado em "#/rota"
  const ABA_DA_ROTA = { modulo: "inicio", licao: "inicio", categorias: "config", categoria: "config", backup: "config" };
  function rotear() {
    const partes = (location.hash || "#/").split("?")[0].replace("#/", "").split("/");
    const rota = partes[0] || "inicio";
    const aba = ABA_DA_ROTA[rota] || rota;
    document.querySelectorAll("nav.abas a").forEach((a) => {
      if (a.dataset.rota === aba) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    });
    const resto = partes.slice(1);
    if (EF.telas[rota]) EF.telas[rota](resto);
    else if (rota === "modulo") telaModulo(partes[1]);
    else if (rota === "licao") telaLicao(partes[1]);
    else if (rota === "dividas") telaDividas();
    else if (rota === "investimentos") telaInvest();
    else if (rota === "config") telaConfig();
    else telaInicio();
  }

  EF.rotear = rotear;
  window.addEventListener("hashchange", rotear);

  // RNF07: conteúdo carregado de arquivos separados do código
  aplicarPrefs();
  Promise.all([fetch("content/modulos.json"), fetch("content/sobre.json")])
    .then((rs) => Promise.all(rs.map((r) => r.json())))
    .then(([dados, textoSobre]) => {
      modulos = dados.sort((a, b) => a.ordem - b.ordem);
      sobre = textoSobre;
      rotear();
    })
    .catch(() => { tela.textContent = "Não foi possível carregar o conteúdo."; });
})();
