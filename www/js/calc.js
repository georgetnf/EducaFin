/*
 * calc.js - Regras de negócio do EducaFin (sem acesso à tela).
 * Fica separado da interface para poder ser testado automaticamente.
 * Funciona no navegador (window.Calc) e no Node.js (require).
 */
(function (raiz, fabrica) {
        if (typeof module === "object" && module.exports) {
            module.exports = fabrica();
        } else {
            raiz.Calc = fabrica();
        }
    })(typeof self !== "undefined" ? self : this, function () {
    "use strict";

    const arred = (n) => Math.round((n + Number.EPSILON) * 100) / 100;

  // Converte texto digitado em número, aceitando "1.500,50", "350,5", "2000" e "1.500"
  function paraNumero(texto) {
    let t = String(texto).trim().replace(/\s/g, "").replace(/^R\$/, "");
    if (t.includes(",")) t = t.replace(/\./g, "").replace(",", ".");
    else if (/^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, "");
    const n = parseFloat(t);
    return Number.isFinite(n) ? n : NaN;
  }

  // ---- Datas: a data é guardada como "AAAA-MM-DD" e o mês como "AAAA-MM" ----
  const mesDe = (iso) => iso.slice(0, 7);

  function deslocarMes(mes, delta) {
    const [a, m] = mes.split("-").map(Number);
    const d = new Date(a, m - 1 + delta, 1);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0");
        }

  // Data de uma despesa fixa no mês; se o dia não existe (ex.: 31 em fevereiro), usa o último dia
  function dataDaFixa(mes, dia) {
    const [a, m] = mes.split("-").map(Number);
    const ultimo = new Date(a, m, 0).getDate();
    return mes + "-" + String(Math.min(dia, ultimo)).padStart(2, "0");
  }

  // 'mes' pode ser "AAAA-MM" (um mês) ou "AAAA" (o ano inteiro)
  const noMes = (lancs, mes) => lancs.filter((l) => String(l.data).slice(0, mes.length) === mes);

  // RF07: entradas, saídas e saldo do mês (transferências entre contas não contam)
  function totaisMes(lancs, mes) {
    let entradas = 0;
    let saidas = 0;
    for (const l of noMes(lancs, mes)) {
      if (l.tipo === "Receita") entradas += l.valor;
      else if (l.tipo === "Despesa") saidas += l.valor;
    }
    return { entradas: arred(entradas), saidas: arred(saidas), saldo: arred(entradas - saidas) };
  }

  // RF17: saldo atual da conta = saldo inicial + movimentações
  function saldoConta(conta, lancs) {
    let s = conta.saldoInicial || 0;
    for (const l of lancs) {
      if (l.tipo === "Receita" && l.contaId === conta.id) s += l.valor;
      else if (l.tipo === "Despesa" && l.contaId === conta.id) s -= l.valor;
      else if (l.tipo === "Transferencia") {
        if (l.contaId === conta.id) s -= l.valor;
        if (l.contaDestinoId === conta.id) s += l.valor;
      }
    }
    return arred(s);
  }

    const saldoTotal = (contas, lancs) => arred(contas.reduce((soma, c) => soma + saldoConta(c, lancs), 0));

    // RF22: totais de cada mês do ano (12 linhas)
  function totaisDoAno(lancs, ano) {
    const linhas = [];
    for (let m = 1; m <= 12; m++) {
      const mes = ano + "-" + String(m).padStart(2, "0");
      linhas.push(Object.assign({ mes }, totaisMes(lancs, mes)));
    }
    return linhas;
  }

  // RF21: total por categoria no mês, do maior para o menor. filtros: {contas, categorias} (Set ou null = todos)
  function totaisPorCategoria(lancs, mes, tipo, filtros) {
    const f = filtros || {};
    const mapa = {};
    for (const l of noMes(lancs, mes)) {
      if (l.tipo !== tipo) continue;
      if (f.contas && !f.contas.has(l.contaId)) continue;
      if (f.categorias && !f.categorias.has(l.categoriaId)) continue;
      mapa[l.categoriaId] = (mapa[l.categoriaId] || 0) + l.valor;
    }
    const total = Object.values(mapa).reduce((a, b) => a + b, 0);
    return Object.keys(mapa)
      .map((categoriaId) => ({ categoriaId, total: arred(mapa[categoriaId]), pct: total ? (mapa[categoriaId] / total) * 100 : 0 }))
      .sort((a, b) => b.total - a.total);
  }

  // RF19: situação das despesas fixas no mês. Uma fixa está paga se existe lançamento ligado a ela no mês.
  function statusFixas(fixas, lancs, mes) {
    const itens = fixas
      .map((f) => {
        const l = lancs.find((x) => x.fixaId === f.id && mesDe(x.data) === mes);
        return { fixa: f, paga: Boolean(l), lancId: l ? l.id : null };
      })
      .sort((a, b) => a.fixa.dia - b.fixa.dia);
    const soma = (lista) => arred(lista.reduce((t, i) => t + i.fixa.valor, 0));
    return { itens, total: soma(itens), restante: soma(itens.filter((i) => !i.paga)) };
  }

// RF20: progresso de uma meta. Tipos: limite (gasto total do mês), categoria (gasto da categoria) e poupanca (valor guardado)
  function progressoMeta(meta, lancs, mes) {
    const alvo = meta.valorAlvo;
    if (meta.tipo === "poupanca") {
      const atual = arred(meta.guardado || 0);
      return { atual, alvo, pct: alvo > 0 ? Math.min(100, Math.round((atual / alvo) * 100)) : 0, status: atual >= alvo ? "atingida" : "andamento" };
    }
    const atual =
      meta.tipo === "limite"
        ? totaisMes(lancs, mes).saidas
        : arred(noMes(lancs, mes).filter((l) => l.tipo === "Despesa" && l.categoriaId === meta.categoriaId).reduce((t, l) => t + l.valor, 0));
    const pct = alvo > 0 ? Math.round((atual / alvo) * 100) : 0;
    const status = atual > alvo ? "estourou" : pct >= 80 ? "atencao" : "ok";
    return { atual, alvo, pct, status };
  }

  // RF08: parcela fixa (Tabela Price). taxaMensal em porcentagem (ex.: 3 = 3% ao mês)
  function simularDivida(valorDevido, taxaMensal, parcelas) {
    if (!(valorDevido > 0) || !(parcelas >= 1) || taxaMensal < 0) return null;
    const i = taxaMensal / 100;
    const parcela = i === 0 ? valorDevido / parcelas : (valorDevido * i) / (1 - Math.pow(1 + i, -parcelas));
    const total = parcela * parcelas;
    return {
      valorDevido: arred(valorDevido),
      parcela: arred(parcela),
      total: arred(total),
      juros: arred(total - valorDevido),
      taxaMensal,
      parcelas,
    };
  }

  // RF09: sugestão de estratégia a partir do resultado da simulação
  function sugerirEstrategia(sim) {
    if (!sim) return "";
    const pesoJuros = sim.juros / sim.valorDevido;
    if (sim.taxaMensal >= 8) {
      return "A taxa é muito alta (típica de cheque especial ou cartão rotativo). Priorize trocar esta dívida por uma mais barata, como um crédito com taxa menor, e evite novas compras parceladas até quitar.";
    }
    if (pesoJuros >= 0.5) {
      return "Os juros somam metade ou mais do valor devido. Tente negociar descontos para pagamento à vista ou reduzir o número de parcelas, se o orçamento permitir.";
    }
    if (pesoJuros >= 0.2) {
      return "Os juros são relevantes. Verifique se há como antecipar parcelas, pois a antecipação costuma reduzir juros, e compare com ofertas de renegociação.";
    }
    return "Os juros estão em um nível moderado. Mantenha as parcelas em dia e use qualquer sobra do orçamento para antecipar pagamentos.";
  }

  // Imposto de Renda regressivo (apenas CDB) conforme o prazo em dias
  function aliquotaIR(dias) {
    if (dias <= 180) return 0.225;
    if (dias <= 360) return 0.2;
    if (dias <= 720) return 0.175;
    return 0.15;
  }

  // RF10: rendimento estimado com juros compostos. Taxas são hipóteses do usuário.
  function simularInvestimento(tipo, valorInicial, taxaMensal, meses) {
    if (!(valorInicial > 0) || !(meses >= 1)) return null;
    const bruto = valorInicial * Math.pow(1 + taxaMensal / 100, meses);
    const ganho = bruto - valorInicial;
    const tributado = tipo === "CDB" && ganho > 0;
    const imposto = tributado ? ganho * aliquotaIR(meses * 30) : 0;
    return {
      tipo,
      valorInicial: arred(valorInicial),
      meses,
      taxaMensal,
      bruto: arred(bruto),
      imposto: arred(imposto),
      liquido: arred(bruto - imposto),
    };
  }

  // RF03: pontuação de um quiz. respostas = [índice escolhido ou null] na ordem das perguntas
  function pontuarQuiz(quiz, respostas) {
    const total = quiz.length;
    const respondidas = respostas.filter((r) => r !== null && r !== undefined).length;
    const acertos = quiz.filter((q, i) => respostas[i] === q.correta).length;
    return { acertos, total, respondidas, completo: respondidas === total };
  }

  // RF05: progresso. modulos = [{id, licoes:[{id}]}], concluidas = ["m1-l1", ...]
  function progressoModulo(modulo, concluidas) {
    const total = modulo.licoes.length;
    if (total === 0) return 0;
    const feitas = modulo.licoes.filter((l) => concluidas.includes(l.id)).length;
    return Math.round((feitas / total) * 100);
  }

  function progressoTotal(modulos, concluidas) {
    const todas = modulos.flatMap((m) => m.licoes);
    if (todas.length === 0) return 0;
    const feitas = todas.filter((l) => concluidas.includes(l.id)).length;
    return Math.round((feitas / todas.length) * 100);
  }

  // RNF08: contraste WCAG entre duas cores hexadecimais (#rrggbb)
  function luminancia(hex) {
    const v = [1, 3, 5].map((p) => parseInt(hex.slice(p, p + 2), 16) / 255);
    const c = v.map((x) => (x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4)));
    return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
  }

  function contraste(corA, corB) {
    const a = luminancia(corA);
    const b = luminancia(corB);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }

  return {
    paraNumero,
    mesDe,
    deslocarMes,
    dataDaFixa,
    noMes,
    totaisMes,
    saldoConta,
    saldoTotal,
    totaisDoAno,
    totaisPorCategoria,
    statusFixas,
    progressoMeta,
    simularDivida,
    sugerirEstrategia,
    aliquotaIR,
    simularInvestimento,
    pontuarQuiz,
    progressoModulo,
    progressoTotal,
    contraste,
  };

});