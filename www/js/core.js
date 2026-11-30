/*
 * core.js - Peças compartilhadas entre as telas (estado, formatação e navegação).
 * Tudo fica no objeto global EF para que os arquivos de tela conversem entre si.
 */
(function (raiz) {
    "use strict";

    const hojeISO = () => {
        const d = new Date();
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
    };

    const EF = {
        estado: Storage.carregar(),
        mes: hojeISO().slice(0, 7), // mês exibido nas telas do orçamento
        busca: "",
        filtros: { contas: null, categorias: null }, // null = todos
        telas: {},
        hojeISO,
        rotear: () => { },
    };

    const tela = document.getElementById("tela");
    const titulo = document.getElementById("titulo-tela");
    const btnVoltar = document.getElementById("btn-voltar");

    EF.tela = tela;
    EF.salvar = () => Storage.salvar(EF.estado);
    EF.moeda = (n) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    // O sinal aparece em texto (+ ou -), para não depender só da cor (acessibilidade)
    EF.moedaSinal = (n) => (n > 0 ? "+" : n < 0 ? "−" : "") + EF.moeda(Math.abs(n));
    EF.esc = (s) =>
        String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    EF.cor = (n) => (n > 0 ? "positivo" : n < 0 ? "negativo" : "");

    EF.mostrar = (tituloTela, html, comVoltar) => {
        titulo.textContent = tituloTela;
        btnVoltar.hidden = !comVoltar;
        tela.innerHTML = html;
        tela.focus();
        window.scrollTo(0, 0);
    };

    const maiuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
    EF.rotuloMes = (mes) => {
        const [a, m] = mes.split("-").map(Number);
        return maiuscula(new Date(a, m - 1, 1).toLocaleDateString("pt-BR", { month: "long", year: "numeric" }));
    };
    EF.mesCurto = (mes) => {
        const [a, m] = mes.split("-").map(Number);
        return new Date(a, m - 1, 1).toLocaleDateString("pt-BR", { month: "short" }).replace(".", "");
    };
    EF.dataCurta = (iso) => iso.slice(8, 10) + "/" + iso.slice(5, 7);

    // Seletor de mês (◀ Julho de 2026 ▶). Ao trocar, a tela atual é desenhada de novo.
    EF.navMes = () =>
        `<div class="navmes"><button type="button" class="btn sec" data-mes="-1" aria-label="Mês anterior">&#9664;</button>
        <strong aria-live="polite">${EF.rotuloMes(EF.mes)}</strong>
        <button type="button" class="btn sec" data-mes="1" aria-label="Próximo mês">&#9654;</button></div>`;
    EF.ligarNavMes = () => {
        tela.querySelectorAll("[data-mes]").forEach((b) => {
            b.onclick = () => {
                EF.mes = Calc.deslocarMes(EF.mes, Number(b.dataset.mes));
                EF.rotear();
            };
        });
    };

    // Atalhos para consultar dados do estado atual (sempre via EF.estado, que pode ser substituído)
    EF.categoria = (id) => EF.estado.categorias.find((c) => c.id === id) || { id, nome: "Sem categoria", icone: "❔", cor: "#757575", tipo: "Despesa" };
    EF.conta = (id) => EF.estado.contas.find((c) => c.id === id) || { id, nome: "Conta removida", tipo: "outra", saldoInicial: 0 };

    btnVoltar.onclick = () => history.back();
    raiz.EF = EF;

})(typeof self !== "undefined" ? self : this);