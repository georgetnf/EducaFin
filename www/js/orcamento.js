/*
 * orcamento.js - Telas do orçamento (versão 1.1): lançamentos, contas,
 * despesas fixas, metas e relatórios. Só usa reais e funciona offline.
 */
(function () {

    "use strict";

    const esc = (s) => EF.esc(s);
    const q = (seletor) => EF.tela.querySelector(seletor);
    const arred = (n) => Math.round((n + Number.EPSILON) * 100) / 100;
    const ir = (hash) => (location.hash === hash ? EF.rotear() : (location.hash = hash));

    const TIPOS_CONTA = { corrente: "Conta corrente", carteira: "Carteira (dinheiro)", poupanca: "Poupança", cartao: "Cartão de crédito", outra: "Outra" };
    const ABAS = [["", "Lançamentos"], ["contas", "Contas"], ["fixas", "Fixas"], ["metas", "Metas"], ["relatorios", "Relatórios"]];
    const CORES_CATEGORIA = ["#c2185b", "#ef6c00", "#f9a825", "#5e35b1", "#00838f", "#1565c0", "#2e7d32", "#757575"];

    const abas = (atual) =>
        `<nav class="chips" aria-label="Seções do orçamento">${ABAS.map(
            ([rota, nome]) => `<a class="chip" href="#/orcamento${rota ? "/" + rota : ""}"${rota === atual ? ' aria-current="page"' : ""}>${nome}</a>`
        ).join("")}</nav>`;

    const opcoes = (lista, selecionado, rotulo) =>
        lista.map((x) => `<option value="${esc(x.id)}"${x.id === selecionado ? " selected" : ""}>${rotulo(x)}</option>`).join("");
    const opcoesCategoria = (tipo, sel) => opcoes(EF.estado.categorias.filter((c) => c.tipo === tipo), sel, (c) => `${c.icone} ${esc(c.nome)}`);
    const opcoesConta = (sel) => opcoes(EF.estado.contas, sel, (c) => esc(c.nome));

    // ---------------------------------------------------------------- Lançamentos (RF06, RF07, RF16)
    function linhaLancamento(l) {
        const transf = l.tipo === "Transferencia";
        const c = transf ? { icone: "↔️", cor: "#546e7a", nome: "Transferência" } : EF.categoria(l.categoriaId);
        const conta = transf ? `${EF.conta(l.contaId).nome} → ${EF.conta(l.contaDestinoId).nome}` : EF.conta(l.contaId).nome;
        const valor = l.tipo === "Receita" ? l.valor : l.tipo === "Despesa" ? -l.valor : 0;
        return `<a class="lanc" href="#/orcamento/editar/${esc(l.id)}">
            <span class="lanc-ic" style="background:${c.cor}" aria-hidden="true">${c.icone}</span>
            <span class="lanc-meio"><strong>${esc(l.descricao)}</strong>
            <span class="suave">${EF.dataCurta(l.data)} &middot; ${esc(c.nome)} &middot; ${esc(conta)}</span></span>
            <span class="lanc-valor ${EF.cor(valor)}">${transf ? EF.moeda(l.valor) : EF.moedaSinal(valor)}</span></a>`;
    }

    function tabelaLancamentos(itens) {
        const linhas = itens
            .map((l) => {
                const transf = l.tipo === "Transferencia";
                const cat = transf ? "↔️ Transferência" : (({ icone, nome }) => `${icone} ${esc(nome)}`)(EF.categoria(l.categoriaId));
                const conta = transf ? `${esc(EF.conta(l.contaId).nome)} → ${esc(EF.conta(l.contaDestinoId).nome)}` : esc(EF.conta(l.contaId).nome);
                const valor = l.tipo === "Receita" ? l.valor : l.tipo === "Despesa" ? -l.valor : 0;
                return `<tr><td>${EF.dataCurta(l.data)}</td><th scope="row"><a class="lanc-link" href="#/orcamento/editar/${esc(l.id)}">${esc(l.descricao)}</a></th><td>${cat}</td><td>${conta}</td><td class="${EF.cor(valor)}">${transf ? EF.moeda(l.valor) : EF.moedaSinal(valor)}</td></tr>`;
            })
            .join("");
        const t = Calc.totaisMes(itens, EF.mes);
        return `<div class="rolagem"><table class="tab-lanc"><thead><tr><th scope="col">Data</th><th scope="col">Descrição</th><th scope="col">Categoria</th><th scope="col">Conta</th><th scope="col">Valor</th></tr></thead>
            <tbody>${linhas}</tbody>
            <tfoot><tr><th scope="row" colspan="4">Saldo (entradas − saídas)</th><td class="${EF.cor(t.saldo)}">${EF.moedaSinal(t.saldo)}</td></tr></tfoot></table></div>`;
    }

    function listaLancamentos() {
        const termo = EF.busca.trim().toLowerCase();
        const itens = Calc.noMes(EF.estado.lancamentos, EF.mes)
            .filter((l) => {
                if (!termo) return true;
                const texto = [l.descricao, l.obs || "", EF.conta(l.contaId).nome, l.tipo === "Transferencia" ? "transferência" : EF.categoria(l.categoriaId).nome].join(" ");
                return texto.toLowerCase().includes(termo);
            })
            .sort((a, b) => b.data.localeCompare(a.data) || b.id.localeCompare(a.id));
        if (!itens.length) return `<p class="suave">${termo ? "Nenhum lançamento encontrado para a busca." : "Nenhum lançamento neste mês."}</p>`;
        return EF.estado.prefs.visao === "tabela" ? tabelaLancamentos(itens) : itens.map(linhaLancamento).join("");
    }

    function telaLancamentos() {
        const t = Calc.totaisMes(EF.estado.lancamentos, EF.mes);
        EF.mostrar(
            "Orçamento",
            `${abas("")}${EF.navMes()}
               <div class="resumo cartao">
                 <div><span class="suave">Entradas</span><strong class="positivo">${EF.moeda(t.entradas)}</strong></div>
                 <div><span class="suave">Saídas</span><strong class="negativo">${EF.moeda(t.saidas)}</strong></div>
                 <div><span class="suave">Saldo do mês</span><strong class="${EF.cor(t.saldo)}">${EF.moedaSinal(t.saldo)}</strong></div>
               </div>
               <div class="alterna" role="group" aria-label="Forma de exibir">
                 <button type="button" class="btn sec" data-visao="lista" aria-pressed="${EF.estado.prefs.visao !== "tabela"}">Lista</button>
                 <button type="button" class="btn sec" data-visao="tabela" aria-pressed="${EF.estado.prefs.visao === "tabela"}">Tabela</button></div>
               <div class="linha"><input id="busca" type="search" placeholder="Buscar lançamento" aria-label="Buscar lançamento" value="${esc(EF.busca)}">
               <a class="btn" href="#/orcamento/novo">+ Adicionar</a></div>
               <p class="suave">Dinheiro que entra (salário, crédito, rendimento, lucro): <a href="#/orcamento/novo?tipo=Receita">+ Adicionar entrada</a></p>
               <div class="cartao lista" id="lista" aria-live="polite">${listaLancamentos()}</div>`,
            false
        );
        EF.ligarNavMes();
        EF.tela.querySelectorAll("[data-visao]").forEach((b) => {
            b.onclick = () => {
                EF.estado.prefs.visao = b.dataset.visao;
                EF.salvar();
                telaLancamentos();
            };
        });
        q("#busca").oninput = (e) => {
            EF.busca = e.target.value;
            q("#lista").innerHTML = listaLancamentos();
        };
    }

    function formLancamento(id) {
        const e = EF.estado;
        const edit = id ? e.lancamentos.find((l) => l.id === id) : null;
        if (id && !edit) return ir("#/orcamento");
        if (!e.contas.length) {
            return EF.mostrar("Novo lançamento", `<div class="aviso"><p>Crie uma conta antes de lançar valores.</p></div><a class="btn" href="#/orcamento/conta/novo">Criar conta</a>`, true);
        }
        const hoje = EF.hojeISO();
        const tipoInicial = /tipo=Receita/.test(location.hash) ? "Receita" : "Despesa";
        const l = edit || { tipo: tipoInicial, descricao: "", valor: "", data: EF.mes === hoje.slice(0, 7) ? hoje : EF.mes + "-01", categoriaId: "", contaId: e.contas[0].id, contaDestinoId: "", obs: "" };
        EF.mostrar(
            edit ? "Editar lançamento" : "Novo lançamento",
            `<form class="cartao" id="form-lanc" novalidate>
                <label for="f-tipo">Tipo</label>
                <select id="f-tipo"><option value="Despesa">Despesa</option><option value="Receita">Receita</option><option value="Transferencia">Transferência entre contas</option></select>
                <label for="f-desc">Descrição</label><input id="f-desc" maxlength="60" value="${esc(l.descricao)}" placeholder="Ex.: Mercado do mês">
                <label for="f-valor">Valor (R$)</label><input id="f-valor" inputmode="decimal" value="${l.valor === "" ? "" : String(l.valor).replace(".", ",")}" placeholder="0,00">
                <label for="f-data">Data</label><input id="f-data" type="date" value="${esc(l.data)}">
                <div id="bloco-cat"><label for="f-cat">Categoria</label><select id="f-cat"></select></div>
                <label for="f-conta" id="rot-conta">Conta</label><select id="f-conta">${opcoesConta(l.contaId)}</select>
                <div id="bloco-destino" hidden><label for="f-destino">Conta de destino</label><select id="f-destino">${opcoesConta(l.contaDestinoId)}</select></div>
                <label for="f-obs">Observação (opcional)</label><input id="f-obs" maxlength="120" value="${esc(l.obs || "")}">
                <p id="f-erro" class="negativo" role="alert"></p>
                <div class="linha"><button class="btn" type="submit">Salvar</button>${edit ? '<button class="btn perigo" type="button" id="btn-excluir">Excluir</button>' : ""}</div>
            </form>`,
            true
        );
        const sel = q("#f-tipo");
        sel.value = l.tipo;
        const atualizaTipo = () => {
            const transf = sel.value === "Transferencia";
            q("#bloco-cat").hidden = transf;
            q("#bloco-destino").hidden = !transf;
            q("#rot-conta").textContent = transf ? "Conta de origem" : "Conta";
            if (!transf) q("#f-cat").innerHTML = opcoesCategoria(sel.value, l.categoriaId);
        };
        sel.onchange = atualizaTipo;
        atualizaTipo();
        q("#form-lanc").onsubmit = (ev) => {
            ev.preventDefault();
            const erro = (m) => { q("#f-erro").textContent = m; };
            const tipo = sel.value;
            const valor = arred(Calc.paraNumero(q("#f-valor").value));
            const descricao = q("#f-desc").value.trim();
            const data = q("#f-data").value;
            if (!descricao) return erro("Informe uma descrição.");
            if (!(valor > 0)) return erro("Informe um valor maior que zero.");
            if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return erro("Informe a data.");
            const reg = Object.assign({ id: Storage.uid() }, edit || {}, { tipo, descricao, valor, data, contaId: q("#f-conta").value, obs: q("#f-obs").value.trim() });
            if (tipo === "Transferencia") {
                const destino = q("#f-destino").value;
                if (!destino || destino === reg.contaId) return erro("Escolha uma conta de destino diferente da origem.");
                reg.contaDestinoId = destino;
                delete reg.categoriaId;
            } else {
                reg.categoriaId = q("#f-cat").value;
                delete reg.contaDestinoId;
            }
            if (edit) e.lancamentos[e.lancamentos.indexOf(edit)] = reg;
            else e.lancamentos.push(reg);
            EF.salvar();
            EF.mes = Calc.mesDe(data);
            ir("#/orcamento");
        };
        if (edit) {
            q("#btn-excluir").onclick = () => {
                if (!confirm("Excluir este lançamento?")) return;
                e.lancamentos = e.lancamentos.filter((x) => x.id !== edit.id);
                EF.salvar();
                ir("#/orcamento");
            };
        }
    }

    // ---------------------------------------------------------------- Contas (RF17)
    function telaContas() {
        const e = EF.estado;
        const total = Calc.saldoTotal(e.contas, e.lancamentos);
        const cartoes = e.contas
            .map((c) => {
                const saldo = Calc.saldoConta(c, e.lancamentos);
                return `<a class="cartao conta" href="#/orcamento/conta/${esc(c.id)}"><span><strong>${esc(c.nome)}</strong><br><span class="suave">${TIPOS_CONTA[c.tipo]}</span></span>
                    <strong class="${EF.cor(saldo)}">${EF.moedaSinal(saldo)}</strong></a>`;
            })
            .join("");
        EF.mostrar(
            "Orçamento",
            `${abas("contas")}<div class="cartao resumo"><div><span class="suave">Saldo total</span><strong class="${EF.cor(total)}">${EF.moedaSinal(total)}</strong></div></div>
       ${cartoes}<a class="btn" href="#/orcamento/conta/novo">+ Nova conta</a>`,
            false
        );
    }

    function formConta(id) {
        const e = EF.estado;
        const edit = id ? e.contas.find((c) => c.id === id) : null;
        if (id && !edit) return ir("#/orcamento/contas");
        const c = edit || { nome: "", tipo: "corrente", saldoInicial: 0 };
        EF.mostrar(
            edit ? "Editar conta" : "Nova conta",
            `<form class="cartao" id="form-conta" novalidate>
                <label for="c-nome">Nome da conta</label><input id="c-nome" maxlength="40" value="${esc(c.nome)}" placeholder="Ex.: Banco, Carteira">
                <label for="c-tipo">Tipo</label><select id="c-tipo">${Object.keys(TIPOS_CONTA).map((k) => `<option value="${k}">${TIPOS_CONTA[k]}</option>`).join("")}</select>
                <label for="c-saldo">Saldo inicial (R$)</label><input id="c-saldo" inputmode="decimal" value="${String(c.saldoInicial).replace(".", ",")}">
                <p class="suave">O saldo inicial é o valor que a conta já tinha antes dos lançamentos registrados aqui. Pode ser negativo.</p>
                <p id="c-erro" class="negativo" role="alert"></p>
                <div class="linha"><button class="btn" type="submit">Salvar</button>${edit ? '<button class="btn perigo" type="button" id="btn-excluir">Excluir</button>' : ""}</div>
            </form>`,
            true
        );
        q("#c-tipo").value = c.tipo;
        q("#form-conta").onsubmit = (ev) => {
            ev.preventDefault();
            const nome = q("#c-nome").value.trim();
            const texto = q("#c-saldo").value.trim();
            const saldo = texto === "" ? 0 : Calc.paraNumero(texto);
            if (!nome) return (q("#c-erro").textContent = "Informe o nome da conta.");
            if (Number.isNaN(saldo)) return (q("#c-erro").textContent = "Informe um saldo inicial válido.");
            const reg = Object.assign({ id: "c-" + Storage.uid() }, edit || {}, { nome, tipo: q("#c-tipo").value, saldoInicial: arred(saldo) });
            if (edit) e.contas[e.contas.indexOf(edit)] = reg;
            else e.contas.push(reg);
            EF.salvar();
            ir("#/orcamento/contas");
        };
        if (edit) {
            q("#btn-excluir").onclick = () => {
                const emUso = e.lancamentos.some((l) => l.contaId === edit.id || l.contaDestinoId === edit.id) || e.fixas.some((f) => f.contaId === edit.id);
                if (emUso) return (q("#c-erro").textContent = "Esta conta tem lançamentos ou despesas fixas. Mova ou exclua esses itens antes.");
                if (e.contas.length === 1) return (q("#c-erro").textContent = "É preciso manter pelo menos uma conta.");
                if (!confirm("Excluir esta conta?")) return;
                e.contas = e.contas.filter((x) => x.id !== edit.id);
                EF.salvar();
                ir("#/orcamento/contas");
            };
        }
    }

// ---------------------------------------------------------------- Despesas fixas (RF19)
    function atrasada(item) {
        if (item.paga) return false;
        const hoje = EF.hojeISO();
        if (EF.mes < hoje.slice(0, 7)) return true;
        return EF.mes === hoje.slice(0, 7) && item.fixa.dia < Number(hoje.slice(8, 10));
    }

    function telaFixas() {
        const e = EF.estado;
        const s = Calc.statusFixas(e.fixas, e.lancamentos, EF.mes);
        const linhas = s.itens
            .map((i) => {
                const c = EF.categoria(i.fixa.categoriaId);
                const atraso = atrasada(i);
                return `<div class="fixa${i.paga ? " paga" : ""}">
                  <span class="dia" aria-label="Dia ${i.fixa.dia}">${String(i.fixa.dia).padStart(2, "0")}</span>
                  <span class="fixa-meio"><strong>${esc(i.fixa.descricao)}</strong>
                    <span class="suave">${c.icone} ${esc(c.nome)} &middot; ${EF.moeda(i.fixa.valor)}</span>
                    <span class="selo ${i.paga ? "selo-ok" : atraso ? "selo-estourou" : "selo-andamento"}">${i.paga ? "Paga" : atraso ? "Atrasada" : "A pagar"}</span></span>
                  <span class="fixa-acoes"><button type="button" class="btn ${i.paga ? "sec" : ""}" data-pagar="${esc(i.fixa.id)}">${i.paga ? "Desfazer" : "Pagar"}</button>
                    <a class="btn sec" href="#/orcamento/fixa/${esc(i.fixa.id)}" aria-label="Editar ${esc(i.fixa.descricao)}">&#9998;</a></span></div>`;
            })
            .join("");
        EF.mostrar(
            "Orçamento",
            `${abas("fixas")}${EF.navMes()}
               <div class="resumo cartao"><div><span class="suave">Total das fixas</span><strong>${EF.moeda(s.total)}</strong></div>
               <div><span class="suave">Falta pagar</span><strong class="${s.restante > 0 ? "negativo" : "positivo"}">${EF.moeda(s.restante)}</strong></div></div>
               <div class="cartao lista">${linhas || '<p class="suave">Nenhuma despesa fixa cadastrada. Cadastre aluguel, internet, assinaturas e outras contas que se repetem todo mês.</p>'}</div>
               <a class="btn" href="#/orcamento/fixa/novo">+ Nova despesa fixa</a>`,
            false
        );
        EF.ligarNavMes();
        EF.tela.querySelectorAll("[data-pagar]").forEach((b) => {
            b.onclick = () => {
                const item = s.itens.find((i) => i.fixa.id === b.dataset.pagar);
                if (item.paga) {
                    e.lancamentos = e.lancamentos.filter((l) => l.id !== item.lancId);
                } else {
                    const f = item.fixa;
                    e.lancamentos.push({ id: Storage.uid(), data: Calc.dataDaFixa(EF.mes, f.dia), descricao: f.descricao, valor: f.valor, tipo: "Despesa", categoriaId: f.categoriaId, contaId: f.contaId, fixaId: f.id, obs: "" });
                }
                EF.salvar();
                EF.rotear();
            };
        });
    }


    function formFixa(id) {
        const e = EF.estado;
        const edit = id ? e.fixas.find((f) => f.id === id) : null;
        if (id && !edit) return ir("#/orcamento/fixas");
        const f = edit || { descricao: "", valor: "", dia: 5, categoriaId: "moradia", contaId: e.contas[0].id };
        EF.mostrar(
            edit ? "Editar despesa fixa" : "Nova despesa fixa",
            `<form class="cartao" id="form-fixa" novalidate>
                <label for="x-desc">Descrição</label><input id="x-desc" maxlength="60" value="${esc(f.descricao)}" placeholder="Ex.: Aluguel">
                <label for="x-valor">Valor (R$)</label><input id="x-valor" inputmode="decimal" value="${f.valor === "" ? "" : String(f.valor).replace(".", ",")}">
                <label for="x-dia">Dia do vencimento (1 a 31)</label><input id="x-dia" inputmode="numeric" value="${f.dia}">
                <label for="x-cat">Categoria</label><select id="x-cat">${opcoesCategoria("Despesa", f.categoriaId)}</select>
                <label for="x-conta">Conta usada no pagamento</label><select id="x-conta">${opcoesConta(f.contaId)}</select>
                <p id="x-erro" class="negativo" role="alert"></p>
                <div class="linha"><button class="btn" type="submit">Salvar</button>${edit ? '<button class="btn perigo" type="button" id="btn-excluir">Excluir</button>' : ""}</div>
            </form>`,
            true
        );
        q("#form-fixa").onsubmit = (ev) => {
            ev.preventDefault();
            const erro = (m) => { q("#x-erro").textContent = m; };
            const descricao = q("#x-desc").value.trim();
            const valor = arred(Calc.paraNumero(q("#x-valor").value));
            const dia = parseInt(q("#x-dia").value, 10);
            if (!descricao) return erro("Informe a descrição.");
            if (!(valor > 0)) return erro("Informe um valor maior que zero.");
            if (!(dia >= 1 && dia <= 31)) return erro("O dia deve estar entre 1 e 31.");
            const reg = Object.assign({ id: "f-" + Storage.uid() }, edit || {}, { descricao, valor, dia, categoriaId: q("#x-cat").value, contaId: q("#x-conta").value });
            if (edit) e.fixas[e.fixas.indexOf(edit)] = reg;
            else e.fixas.push(reg);
            EF.salvar();
            ir("#/orcamento/fixas");
        };
        if (edit) {
            q("#btn-excluir").onclick = () => {
                if (!confirm("Excluir esta despesa fixa? Os lançamentos já pagos continuam no histórico.")) return;
                e.fixas = e.fixas.filter((x) => x.id !== edit.id);
                EF.salvar();
                ir("#/orcamento/fixas");
            };
        }
    }

    // ---------------------------------------------------------------- Metas (RF20)
    const ROTULO_META = { limite: "Limite de gastos do mês", categoria: "Orçamento por categoria", poupanca: "Juntar dinheiro" };
    const ROTULO_STATUS = { ok: "Dentro do limite", atencao: "Atenção", estourou: "Limite estourado", andamento: "Em andamento", atingida: "Meta atingida" };

    function telaMetas() {
        const e = EF.estado;
        const cartoes = e.metas
            .map((m) => {
                const p = Calc.progressoMeta(m, e.lancamentos, EF.mes);
                const gasto = m.tipo !== "poupanca";
                const detalhe = m.tipo === "categoria" ? ` &middot; ${EF.categoria(m.categoriaId).icone} ${esc(EF.categoria(m.categoriaId).nome)}` : "";
                return `<div class="cartao meta">
                  <div class="meta-topo"><strong>${esc(m.nome)}</strong><span class="selo selo-${p.status}">${ROTULO_STATUS[p.status]}</span></div>
                  <p class="suave">${ROTULO_META[m.tipo]}${detalhe}</p>
                  <p>${EF.moeda(p.atual)} de ${EF.moeda(p.alvo)}${gasto ? " neste mês" : ""}</p>
                  <div class="barra st-${p.status}" role="progressbar" aria-valuenow="${Math.min(100, p.pct)}" aria-valuemin="0" aria-valuemax="100" aria-label="Progresso da meta ${esc(m.nome)}"><span style="width:${Math.min(100, p.pct)}%"></span></div>
                  <p class="suave">${p.pct}%</p>
                  ${m.tipo === "poupanca" ? `<form class="linha" data-guardar="${esc(m.id)}"><input inputmode="decimal" placeholder="Valor a guardar (R$)" aria-label="Valor a guardar"><button class="btn" type="submit">Guardar</button></form>` : ""}
                  <a class="btn sec" href="#/orcamento/meta/${esc(m.id)}">Editar</a></div>`;
            })
            .join("");
        EF.mostrar(
            "Orçamento",
            `${abas("metas")}${EF.navMes()}${cartoes || '<div class="cartao"><p class="suave">Nenhuma meta ainda. Crie um limite de gastos, um orçamento para uma categoria ou uma meta para juntar dinheiro.</p></div>'}
             <a class="btn" href="#/orcamento/meta/novo">+ Nova meta</a>`,
            false
        );
        EF.ligarNavMes();
        EF.tela.querySelectorAll("[data-guardar]").forEach((f) => {
            f.onsubmit = (ev) => {
                ev.preventDefault();
                const v = Calc.paraNumero(f.querySelector("input").value);
                if (!(v > 0)) return;
                const meta = e.metas.find((m) => m.id === f.dataset.guardar);
                meta.guardado = arred((meta.guardado || 0) + v);
                EF.salvar();
                EF.rotear();
            };
        });
    }

    function formMeta(id) {
        const e = EF.estado;
        const edit = id ? e.metas.find((m) => m.id === id) : null;
        if (id && !edit) return ir("#/orcamento/metas");
        const m = edit || { tipo: "limite", nome: "", valorAlvo: "", categoriaId: "lazer", guardado: 0 };
        EF.mostrar(
            edit ? "Editar meta" : "Nova meta",
            `<form class="cartao" id="form-meta" novalidate>
                <label for="m-tipo">Tipo de meta</label><select id="m-tipo">${Object.keys(ROTULO_META).map((k) => `<option value="${k}">${ROTULO_META[k]}</option>`).join("")}</select>
                <label for="m-nome">Nome</label><input id="m-nome" maxlength="50" value="${esc(m.nome)}" placeholder="Ex.: Reserva de emergência">
                <label for="m-alvo">Valor da meta (R$)</label><input id="m-alvo" inputmode="decimal" value="${m.valorAlvo === "" ? "" : String(m.valorAlvo).replace(".", ",")}">
                <div id="m-bloco-cat"><label for="m-cat">Categoria</label><select id="m-cat">${opcoesCategoria("Despesa", m.categoriaId)}</select></div>
                <div id="m-bloco-guardado"><label for="m-guardado">Valor já guardado (R$)</label><input id="m-guardado" inputmode="decimal" value="${String(m.guardado || 0).replace(".", ",")}"></div>
                <p id="m-ajuda" class="suave"></p>
                <p id="m-erro" class="negativo" role="alert"></p>
                <div class="linha"><button class="btn" type="submit">Salvar</button>${edit ? '<button class="btn perigo" type="button" id="btn-excluir">Excluir</button>' : ""}</div>
            </form>`,
            true
        );
        const tipo = q("#m-tipo");
        tipo.value = m.tipo;
        const ajuda = { limite: "Compara tudo o que você gastou no mês com este valor.", categoria: "Compara o gasto de uma categoria no mês com este valor.", poupanca: "Acompanha quanto você já juntou para um objetivo." };
        const atualiza = () => {
            q("#m-bloco-cat").hidden = tipo.value !== "categoria";
            q("#m-bloco-guardado").hidden = tipo.value !== "poupanca";
            q("#m-ajuda").textContent = ajuda[tipo.value];
        };
        tipo.onchange = atualiza;
        atualiza();
        q("#form-meta").onsubmit = (ev) => {
            ev.preventDefault();
            const erro = (t) => { q("#m-erro").textContent = t; };
            const valorAlvo = arred(Calc.paraNumero(q("#m-alvo").value));
            if (!(valorAlvo > 0)) return erro("Informe um valor maior que zero para a meta.");
            const t = tipo.value;
            const nome = q("#m-nome").value.trim() || (t === "limite" ? "Limite de gastos" : t === "categoria" ? "Orçamento: " + EF.categoria(q("#m-cat").value).nome : "Minha meta");
            const reg = Object.assign({ id: "m-" + Storage.uid() }, edit || {}, { tipo: t, nome: nome.slice(0, 50), valorAlvo });
            if (t === "categoria") reg.categoriaId = q("#m-cat").value; else delete reg.categoriaId;
            if (t === "poupanca") reg.guardado = arred(Math.max(0, Calc.paraNumero(q("#m-guardado").value) || 0)); else delete reg.guardado;
            if (edit) e.metas[e.metas.indexOf(edit)] = reg;
            else e.metas.push(reg);
            EF.salvar();
            ir("#/orcamento/metas");
        };
        if (edit) {
            q("#btn-excluir").onclick = () => {
                if (!confirm("Excluir esta meta?")) return;
                e.metas = e.metas.filter((x) => x.id !== edit.id);
                EF.salvar();
                ir("#/orcamento/metas");
            };
        }
    }

    // ---------------------------------------------------------------- Relatórios (RF21, RF22)
    const conjunto = (lista) => (lista ? new Set(lista) : null);

    function barras(tipo, mes) {
        const f = EF.filtros;
        const dados = Calc.totaisPorCategoria(EF.estado.lancamentos, mes, tipo, { contas: conjunto(f.contas), categorias: conjunto(f.categorias) });
        if (!dados.length) return '<p class="suave">Nenhum valor para os filtros escolhidos.</p>';
        const maior = dados[0].total;
        const soma = arred(dados.reduce((t, d) => t + d.total, 0));
        return (
            `<p class="total-grafico"><span class="suave">Total</span> <strong>${EF.moeda(soma)}</strong></p>` +
            dados
                .map((d) => {
                    const c = EF.categoria(d.categoriaId);
                    return `<div class="barra-cat"><div class="rotulo"><span>${c.icone} ${esc(c.nome)}</span><strong>${EF.moeda(d.total)} <span class="suave">(${d.pct.toFixed(1).replace(".", ",")}%)</span></strong></div>
                    <div class="trilho"><span style="width:${Math.max(2, (d.total / maior) * 100)}%;background:${c.cor}"></span></div></div>`;
                })
                .join("")
        );
    }

    function caixasFiltro(nome, lista, rotulo, selecionados) {
        return `<fieldset class="filtro"><legend>${nome}</legend>
        <div class="linha"><button type="button" class="btn sec" data-todos="${nome}">Todas</button><button type="button" class="btn sec" data-nenhuma="${nome}">Nenhuma</button></div>
        ${lista.map((x) => `<label class="check"><input type="checkbox" data-filtro="${nome}" value="${esc(x.id)}"${!selecionados || selecionados.includes(x.id) ? " checked" : ""}> ${rotulo(x)}</label>`).join("")}</fieldset>`;
    }

    function graficoAnual(anual) {
        const maior = Math.max(1, ...anual.map((l) => Math.max(l.entradas, l.saidas)));
        return anual
            .map(
                (l) => `<div class="barra-cat"><div class="rotulo"><strong>${EF.mesCurto(l.mes)}</strong><span class="suave">${EF.moeda(l.entradas)} entrou &middot; ${EF.moeda(l.saidas)} saiu</span></div>
                  <div class="trilho"><span style="width:${(l.entradas / maior) * 100}%;background:var(--ok)"></span></div>
                  <div class="trilho"><span style="width:${(l.saidas / maior) * 100}%;background:var(--erro)"></span></div></div>`
            )
            .join("");
    }

    function telaRelatorios() {
        const e = EF.estado;
        const ano = EF.mes.slice(0, 4);
        const porAno = EF.periodo === "ano";
        const chave = porAno ? ano : EF.mes;
        const anual = Calc.totaisDoAno(e.lancamentos, ano);
        const soma = anual.reduce((t, l) => ({ entradas: t.entradas + l.entradas, saidas: t.saidas + l.saidas }), { entradas: 0, saidas: 0 });
        const linhas = anual
            .map((l) => `<tr><th scope="row">${EF.mesCurto(l.mes)}</th><td>${EF.moeda(l.entradas)}</td><td>${EF.moeda(l.saidas)}</td><td class="${EF.cor(l.saldo)}">${EF.moedaSinal(l.saldo)}</td></tr>`)
            .join("");
        EF.mostrar(
            "Orçamento",
            `${abas("relatorios")}
               <section class="cartao"><h3>Totais por mês em ${ano}</h3>
                <div class="navmes"><button type="button" class="btn sec" data-ano="-1" aria-label="Ano anterior">&#9664;</button><strong>${ano}</strong><button type="button" class="btn sec" data-ano="1" aria-label="Próximo ano">&#9654;</button></div>
                <div class="rolagem"><table><thead><tr><th scope="col">Mês</th><th scope="col">Entradas</th><th scope="col">Saídas</th><th scope="col">Resultado</th></tr></thead>
                <tbody>${linhas}</tbody>
                <tfoot><tr><th scope="row">Total</th><td>${EF.moeda(arred(soma.entradas))}</td><td>${EF.moeda(arred(soma.saidas))}</td><td class="${EF.cor(soma.entradas - soma.saidas)}">${EF.moedaSinal(arred(soma.entradas - soma.saidas))}</td></tr></tfoot></table></div></section>
               <section class="cartao"><h3>Entradas e saídas em ${ano}</h3>${graficoAnual(anual)}
                <p class="suave"><span class="positivo">Verde</span>: entradas. <span class="negativo">Vermelho</span>: saídas.</p></section>
               <section class="cartao"><h3>Por categoria</h3>
                <div class="alterna" role="group" aria-label="Período">
                  <button type="button" class="btn sec" data-periodo="mes" aria-pressed="${!porAno}">Mês</button>
                  <button type="button" class="btn sec" data-periodo="ano" aria-pressed="${porAno}">Ano ${ano}</button></div>
                ${porAno ? "" : EF.navMes()}
                <details class="filtros"><summary>Filtros por conta e categoria</summary>
                  ${caixasFiltro("Contas", e.contas, (c) => esc(c.nome), EF.filtros.contas)}
                  ${caixasFiltro("Categorias", e.categorias, (c) => `${c.icone} ${esc(c.nome)}`, EF.filtros.categorias)}
                </details>
                <h4>Gastos</h4><div id="graf-gastos">${barras("Despesa", chave)}</div>
                <h4>Receitas</h4><div id="graf-receitas">${barras("Receita", chave)}</div></section>`,
            false
        );
        if (!porAno) EF.ligarNavMes();
        EF.tela.querySelectorAll("[data-periodo]").forEach((b) => {
            b.onclick = () => {
                EF.periodo = b.dataset.periodo;
                telaRelatorios();
            };
        });
        EF.tela.querySelectorAll("[data-ano]").forEach((b) => {
            b.onclick = () => {
                EF.mes = Calc.deslocarMes(EF.mes, 12 * Number(b.dataset.ano));
                EF.rotear();
            };
        });
        const aplicaFiltros = () => {
            const pega = (nome, todos) => {
                const marcados = [...EF.tela.querySelectorAll(`[data-filtro="${nome}"]`)].filter((c) => c.checked).map((c) => c.value);
                return marcados.length === todos.length ? null : marcados;
            };
            EF.filtros.contas = pega("Contas", e.contas);
            EF.filtros.categorias = pega("Categorias", e.categorias);
            q("#graf-gastos").innerHTML = barras("Despesa", chave);
            q("#graf-receitas").innerHTML = barras("Receita", chave);
        };
        EF.tela.querySelectorAll("[data-filtro]").forEach((c) => (c.onchange = aplicaFiltros));
        const marcaTodos = (nome, valor) => {
            EF.tela.querySelectorAll(`[data-filtro="${nome}"]`).forEach((c) => (c.checked = valor));
            aplicaFiltros();
        };
        EF.tela.querySelectorAll("[data-todos]").forEach((b) => (b.onclick = () => marcaTodos(b.dataset.todos, true)));
        EF.tela.querySelectorAll("[data-nenhuma]").forEach((b) => (b.onclick = () => marcaTodos(b.dataset.nenhuma, false)));
    }

    // ---------------------------------------------------------------- Roteamento interno
    EF.cores = CORES_CATEGORIA;
    EF.telas.orcamento = (p) => {
        const [a, b] = p;
        if (!a) return telaLancamentos();
        if (a === "novo") return formLancamento(null);
        if (a === "editar") return formLancamento(b);
        if (a === "contas") return telaContas();
        if (a === "conta") return formConta(b === "novo" ? null : b);
        if (a === "fixas") return telaFixas();
        if (a === "fixa") return formFixa(b === "novo" ? null : b);
        if (a === "metas") return telaMetas();
        if (a === "meta") return formMeta(b === "novo" ? null : b);
        if (a === "relatorios") return telaRelatorios();
        return telaLancamentos();
    };

})();