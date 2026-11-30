/*
 * dados.js - Categorias personalizadas, backup (exportar/importar) e dados de exemplo.
 */
(function () {
    "use strict";

    const esc = (s) => EF.esc(s);
    const q = (seletor) => EF.tela.querySelector(seletor);
    const ir = (hash) => (location.hash === hash ? EF.rotear() : (location.hash = hash));
    const ICONES = ["🏠", "🛒", "🍽️", "🚌", "💊", "📚", "🎮", "💡", "🔁", "👕", "🎁", "📦", "💼", "💵", "📈", "🐶", "🎓", "✈️", "🧾", "🔧"];

    // ---------------------------------------------------------------- Categorias (RF16)
    function telaCategorias() {
        const e = EF.estado;
        const grupo = (tipo, titulo) =>
            `<section class="cartao"><h3>${titulo}</h3><ul class="itens">${e.categorias
                .filter((c) => c.tipo === tipo)
                .map((c) => `<li><a class="lanc" href="#/categoria/${esc(c.id)}"><span class="lanc-ic" style="background:${c.cor}" aria-hidden="true">${c.icone}</span><span class="lanc-meio"><strong>${esc(c.nome)}</strong></span><span aria-hidden="true">&#9998;</span></a></li>`)
                .join("")}</ul></section>`;
        EF.mostrar("Categorias", `${grupo("Despesa", "Categorias de despesa")}${grupo("Receita", "Categorias de receita")}<a class="btn" href="#/categoria/novo">+ Nova categoria</a>`, true);
    }

    function formCategoria(id) {
        const e = EF.estado;
        const edit = id && id !== "novo" ? e.categorias.find((c) => c.id === id) : null;
        if (id && id !== "novo" && !edit) return ir("#/categorias");
        const c = edit || { nome: "", tipo: "Despesa", icone: "📦", cor: EF.cores[0] };
        let icone = c.icone;
        let cor = c.cor;
        EF.mostrar(
            edit ? "Editar categoria" : "Nova categoria",
                `<form class="cartao" id="form-cat" novalidate>
                <label for="g-nome">Nome</label><input id="g-nome" maxlength="40" value="${esc(c.nome)}">
                ${edit ? `<p class="suave">Tipo: ${c.tipo === "Despesa" ? "despesa" : "receita"} (não pode ser alterado)</p>` : '<label for="g-tipo">Tipo</label><select id="g-tipo"><option value="Despesa">Despesa</option><option value="Receita">Receita</option></select>'}
                <label>Ícone</label><div class="cores" id="g-icones">${ICONES.map((i) => `<button type="button" class="icone" data-icone="${i}" aria-pressed="${i === icone}" aria-label="Ícone ${i}">${i}</button>`).join("")}</div>
                <label>Cor</label><div class="cores" id="g-cores">${EF.cores.map((k) => `<button type="button" data-cor="${k}" style="background:${k}" aria-pressed="${k === cor}" aria-label="Cor ${k}"></button>`).join("")}</div>
                <p id="g-erro" class="negativo" role="alert"></p>
                <div class="linha"><button class="btn" type="submit">Salvar</button>${edit ? '<button class="btn perigo" type="button" id="btn-excluir">Excluir</button>' : ""}</div>
            </form>`,
            true
        );
        const escolhe = (caixa, atributo, aplicar) =>
            q(caixa).querySelectorAll("button").forEach((b) => {
                b.onclick = () => {
                    aplicar(b.dataset[atributo]);
                    q(caixa).querySelectorAll("button").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
                };
            });
        escolhe("#g-icones", "icone", (v) => (icone = v));
        escolhe("#g-cores", "cor", (v) => (cor = v));
        q("#form-cat").onsubmit = (ev) => {
            ev.preventDefault();
            const nome = q("#g-nome").value.trim();
            if (!nome) retunr(q("#g-erro").textContent = "Informe o nome da categoria.");
            const reg = Object.assign({ id: "k-" + Storage.uid(), tipo: edit ? c.tipo : q("#g-tipo").value }, edit || {}, { nome, icone, cor });
            if (edit) e.categorias[e.categorias.indexOf(edit)] = reg;
            else e.categorias.push(reg);
            EF.salvar();
            ir("#/categorias");
        };
        if (edit) {
            q("btn-excluir").onclick = () => {
                const emUso = e.lancamentos.some((l) => l.categoriaId === edit.id) || e.fixas.some((f) => f.categoriaId === edit.id) || e.metas.some((m) => m.categoriaId === edit.id);
                if (emUso) return (q("#g-erro").textContent = "Esta categoria está em uso em lançamentos, despesas fixas ou metas.");
                if (!confirm("Excluir esta categoria?")) return;
                e.categorias = e.categorias.filter((x) => x.id !== edit.id);
                EF.salvar();
                ir("#/categorias");
            };
        }
    }

    // ---------------------------------------------------------------- Dados de exemplo (fictícios)
    //REMOVER NA VERSÃO FINAL?
    function gerarExemplo() {
        const e = Storage.copiaPadrao();
        e.concluidas = EF.estado.concluidas;
        e.quiz = EF.estado.quiz;
        e.prefs = EF.estado.prefs;
        e.contas = [
            { id: "c-banco", nome: "Banco (conta corrente)", tipo: "corrente", saldoInicial: 1200 },
            { id: "c-carteira", nome: "Carteira", tipo: "carteira", saldoInicial: 150 },
            { id: "c-poup", nome: "Poupança", tipo: "poupanca", saldoInicial: 1500 },
        ];
        e.fixas = [
            { id: "f-aluguel", descricao: "Aluguel", valor: 900, dia: 1, categoriaId: "moradia", contaId: "c-banco" },
            { id: "f-luz", descricao: "Energia elétrica", valor: 150, dia: 10, categoriaId: "contas", contaId: "c-banco" },
            { id: "f-agua", descricao: "Água", valor: 70, dia: 10, categoriaId: "contas", contaId: "c-banco" },
            { id: "f-net", descricao: "Internet", valor: 80, dia: 15, categoriaId: "contas", contaId: "c-banco" },
            { id: "f-stream", descricao: "Streaming de vídeo", valor: 39.9, dia: 20, categoriaId: "assinaturas", contaId: "c-banco" },
            { id: "f-academia", descricao: "Academia", valor: 99.9, dia: 25, categoriaId: "saude", contaId: "c-banco" },
        ];
        const hoje = EF.hojeISO();
        const atual = hoje.slice(0, 7);
        const ano = atual.slice(0, 4);
        for (let i = 1; i <= 12; i++) { // janeiro a dezembro do ano atual (para testar o relatório anual)
            const mes = ano + "-" + String(i).padStart(2, "0");
            const limite = 28;
            const v = (i * 7) % 40; // pequena variação previsível entre os meses
            const add = (dia, descricao, valor, tipo, categoriaId, contaId, extra) => {
                if (dia > limite) return;
                e.lancamentos.push(Object.assign({ id: Storage.uid(), data: Calc.dataDaFixa(mes, dia), descricao, valor, tipo, categoriaId, contaId: contaId || "c-banco", obs: "" }, extra));
            };
            add(5, "Salário", 3200, "Receita", "salario");
            if (limite >= 3) {
                e.lancamentos.push({ id: Storage.uid(), data: Calc.dataDaFixa(mes, 3), descricao: "Saque para a carteira", valor: 520, tipo: "Transferencia", contaId: "c-banco", contaDestinoId: "c-carteira", obs: "" });
            }
            if (i % 2 === 0) add(18, "Trabalho extra", 250, "Receita", "extra");
            e.fixas.forEach((f) => add(f.dia, f.descricao, f.valor, "Despesa", f.categoriaId, f.contaId, { fixaId: f.id }));
            add(7, "Supermercado do mês", 280 + v, "Despesa", "mercado");
            add(21, "Compras da semana", 190 + v, "Despesa", "mercado", "c-carteira");
            add(12, "Almoço com a família", 85 + v / 2, "Despesa", "restaurante", "c-carteira");
            add(9, "Combustível", 170 + v, "Despesa", "transporte");
            add(23, "Transporte por aplicativo", 45 + v / 4, "Despesa", "transporte", "c-carteira");
            add(14, "Cinema e lanche", 70 + v, "Despesa", "lazer", "c-carteira");
            add(27, "Farmácia", 55 + v / 2, "Despesa", "saude");
            if (i % 3 === 0) add(16, "Roupas", 160, "Despesa", "vestuario");
            if (limite >= 6) {
                e.lancamentos.push({ id: Storage.uid(), data: Calc.dataDaFixa(mes, 6), descricao: "Guardar na poupança", valor: 400, tipo: "Transferencia", contaId: "c-banco", contaDestinoId: "c-poup", obs: "" });
            }
        }
        e.metas = [
            { id: "m-limite", tipo: "limite", nome: "Limite de gastos do mês", valorAlvo: 2800 },
            { id: "m-lazer", tipo: "categoria", nome: "Orçamento: Lazer", valorAlvo: 100, categoriaId: "lazer" },
            { id: "m-rest", tipo: "categoria", nome: "Orçamento: Restaurante", valorAlvo: 300, categoriaId: "restaurante" },
            { id: "m-reserva", tipo: "poupanca", nome: "Reserva de emergência", valorAlvo: 9000, guardado: 2400 },
        ];
        return e;
    }

    // ---------------------------------------------------------------- Backup (RF23)
    async function exportar() {
        const nome = "educafin-backup-" + EF.hojeISO() + ".json";
        const texto = Storage.gerarBackup(EF.estado);
        const cap = window.Capacitor;
        const plugins = cap && cap.Plugins;
        if (cap && cap.isNativePlatform && cap.isNativePlatform() && plugins && plugins.Filesystem && plugins.Share) {
            // No celular: grava o arquivo e abre a folha de compartilhamento do Android
            const r = await plugins.Filesystem.writeFile({ path: nome, data: texto, directory: "CACHE", encoding: "utf8" });
            await plugins.Share.share({ title: "Backup do EducaFin", url: r.uri, dialogTitle: "Salvar ou enviar o backup" });
        } else {
            const link = document.createElement("a");
            link.href = URL.createObjectURL(new Blob([texto], { type: "application/json" }));
            link.download = nome;
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(link.href), 1000);
        }
    }

    function telaBackup() {
        EF.mostrar(
            "Backup e dados",
            `<div class="cartao"><h3>Exportar</h3><p>Gera um arquivo com todos os seus dados (lançamentos, contas, metas e progresso). Guarde em local seguro: o EducaFin não envia nada para a internet.</p>
        <button class="btn" id="btn-exportar">Exportar backup</button><p id="b-msg-exp" class="suave" role="status"></p></div>
       <div class="cartao"><h3>Importar</h3><p>Escolha um arquivo de backup do EducaFin. Seus dados atuais serão substituídos.</p>
        <label for="b-arquivo">Arquivo de backup (.json)</label><input id="b-arquivo" type="file" accept=".json,application/json">
        <p id="b-msg-imp" class="negativo" role="alert"></p></div>
       <div class="cartao"><h3>Dados de exemplo</h3><p>Carrega o ano inteiro (janeiro a dezembro) de lançamentos fictícios para você conhecer as telas e os relatórios. Substitui seus dados atuais.</p>
        <button class="btn sec" id="btn-exemplo">Carregar dados de exemplo</button></div>`,
            true
        );
        q("#btn-exportar").onclick = async () => {
            try {
                await exportar();
                q("#b-msg-exp").textContent = "Backup gerado.";
            } catch (erro) {
                q("#b-msg-exp").textContent = "Não foi possível gerar o backup neste aparelho.";
            }
        };
        q("#b-arquivo").onchange = async (ev) => {
            const arquivo = ev.target.files[0];
            if (!arquivo) return;
            const r = Storage.lerBackup(await arquivo.text());
            if (!r.ok) return (q("#b-msg-imp").textContent = r.erro);
            const n = r.estado;
            if (!confirm(`Substituir seus dados atuais por este backup (${n.lancamentos.length} lançamentos, ${n.contas.length} contas)?`)) return;
            EF.estado = r.estado;
            EF.salvar();
            ir("#/orcamento");
        };
        q("#btn-exemplo").onclick = () => {
            if (!confirm("Substituir seus dados atuais pelos dados de exemplo?")) return;
            EF.estado = gerarExemplo();
            EF.salvar();
            ir("#/orcamento");
        };
    }

    EF.telas.categorias = telaCategorias;
    EF.telas.categoria = (p) => formCategoria(p[0]);
    EF.telas.backup = telaBackup;

})();