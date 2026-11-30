/*
 * storage.js - Armazenamento 100% local (RNF05, RNF06, RF14).
 * Nada é enviado a servidores. Os dados ficam no aparelho do usuário.
 * O campo "v" guarda a versão do formato, para preservar os dados
 * entre atualizações do app (RNF10). Versão 2 = orçamento completo (app v1.1).
 */
(function (raiz) {
    "use strict";

    const CHAVE = "educafin:estado";
    const VERSAO = 2;

    const CATEGORIAS_PADRAO = [
        { id: "moradia", nome: "Moradia", icone: "🏠", cor: "#c2185b", tipo: "Despesa" },
        { id: "mercado", nome: "Supermercado", icone: "🛒", cor: "#ef6c00", tipo: "Despesa" },
        { id: "restaurante", nome: "Restaurante", icone: "🍽️", cor: "#f9a825", tipo: "Despesa" },
        { id: "transporte", nome: "Transporte", icone: "🚌", cor: "#5e35b1", tipo: "Despesa" },
        { id: "saude", nome: "Saúde", icone: "💊", cor: "#00838f", tipo: "Despesa" },
        { id: "educacao", nome: "Educação", icone: "📚", cor: "#1565c0", tipo: "Despesa" },
        { id: "lazer", nome: "Lazer", icone: "🎮", cor: "#fdd835", tipo: "Despesa" },
        { id: "contas", nome: "Contas (luz, água, internet)", icone: "💡", cor: "#c79100", tipo: "Despesa" },
        { id: "assinaturas", nome: "Assinaturas", icone: "🔁", cor: "#ba68c8", tipo: "Despesa" },
        { id: "vestuario", nome: "Vestuário", icone: "👕", cor: "#6d4c41", tipo: "Despesa" },
        { id: "doacoes", nome: "Doações", icone: "🎁", cor: "#d81b60", tipo: "Despesa" },
        { id: "outros-d", nome: "Outras despesas", icone: "📦", cor: "#757575", tipo: "Despesa" },
        { id: "salario", nome: "Salário", icone: "💼", cor: "#2e7d32", tipo: "Receita" },
        { id: "extra", nome: "Renda extra", icone: "💵", cor: "#43a047", tipo: "Receita" },
        { id: "rendimentos", nome: "Rendimentos", icone: "📈", cor: "#00897b", tipo: "Receita" },
        { id: "credito", nome: "Crédito", icone: "🏦", cor: "#1e88e5", tipo: "Receita" },
        { id: "lucro", nome: "Lucro", icone: "💰", cor: "#689f38", tipo: "Receita" },
        { id: "outro-r", nome: "Outras Receitas", icone: "➕", cor: "#7cb342", tipo: "Receita" },
    ];

    const TIPOS_LANC = ["Receita", "Despesa", "Transferencia"];
    const TIPOS_CONTA = ["corrente", "carteira", "poupanca", "cartao", "outra"];
    const TIPOS_META = ["limite", "categoria", "poupanca"];

    const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

    function copiaPadrao() {
        return {
            v: VERSAO,
            concluidas: [],
            quiz: {},
            contas: [{ id: "c-carteira", nome: "Carteira", tipo: "carteira", saldoInicial: 0 }],
            categorias: JSON.parse(JSON.stringify(CATEGORIAS_PADRAO)),
            lancamentos: [],
            fixas: [],
            metas: [],
            prefs: { tema: "claro", corPrimaria: "#0d47a1", tamanhoFonte: 100 },
        };
    }

    const ehTexto = (x) => typeof x === "string" && x.length > 0 && x.length <= 80;
    const ehNumero = (x) => typeof x === "number" && Number.isFinite(x);
    const ehData = (x) => typeof x === "string" && /^\d{4}-\d{2}-\d{2}$/.test(x);

    // Cada filtro descarta registros inválidos, para que um backup corrompido nunca quebre o app
    const validaConta = (c) => c && ehTexto(c.id) && ehTexto(c.nome) && TIPOS_CONTA.includes(c.tipo) && ehNumero(c.saldoInicial);
    const validaCategoria = (c) => c && ehTexto(c.id) && ehTexto(c.nome) && typeof c.icone === "string" && /^#[0-9a-fA-F]{6}$/.test(c.cor) && ["Receita", "Despesa"].includes(c.tipo);
    const validaLanc = (l) => 
        l && ehTexto(l.id) && ehData(l.data) && ehNumero(l.valor) && l.valor > 0 && TIPOS_LANC.includes(l.tipo) && ehTexto(l.contaId) && typeof l.descricao === "string";
    const validaFixa = (f) => f && ehTexto(f.id) && ehTexto(f.descricao) && ehNumero(f.valor) && f.valor > 0 && Number.isInteger(f.dia) && f.dia >= 1 && f.dia <= 31;
    const validaMeta = (m) => m && ehTexto(m.id) && ehTexto(m.nome) && TIPOS_META.includes(m.tipo) && ehNumero(m.valorAlvo) && m.valorAlvo > 0;

    const lista = (x, valida) => (Array.isArray(x) ? x.filter(valida) : []);

    // dd/mm/aaaa (formato da versão 1.0) -> aaaa-mm-dd
    function dataAntiga(texto) {
        const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(String(texto));
        return m ? m[3] + "-" + m[2].padStart(2, "0") + "-" + m[1].padStart(2, "0") : null;
    }

    // Converte o orçamento da versão 1.0 (categoria em texto livre) para o formato da versão 2
    function migrarV1(antigo, novo) { 
        const porNome = (nome, tipo) => novo.categorias.find((c) => c.tipo === tipo && c.nome.toLowerCase() === String(nome).toLowerCase());
        for (const it of antigo) {
            const data = dataAntiga(it.data);
            if (!data || !ehNumero(it.valor) || it.valor <= 0 || !["Receita", "Despesa"].includes(it.tipo)) continue;
            let cat = porNome(it.categoria, it.tipo);
            if (!cat) {
                cat = { id: "m-" + uid(), nome: String(it.categoria || "Outras").slice(0, 40), icone: "📦", cor: "#757575", tipo: it.tipo };
                novo.categorias.push(cat);
            }
            novo.lancamentos.push({ id: "v1-" + it.id, data, descricao: cat.nome, valor: it.valor, tipo: it.tipo, categoriaId: cat.id, contaId: novo.contas[0].id, obs: "" });
        }
    }

    // Aceita qualquer estado (antigo, novo, vazio ou inválido) e devolve um estado válido da versão atual
    function migrar(estado) {
        const novo = copiaPadrao();
        if (!estado || typeof estado !== "object") return novo;
        if (Array.isArray(estado.concluidas)) novo.concluidas = estado.concluidas.filter((x) => typeof x === "string");
        if (estado.quiz && typeof estado.quiz === "object" && !Array.isArray(estado.quiz)) {
            for (const [id, n] of Object.entries(estado.quiz)) if (/^\d+\.\d+$/.test(id) && Number.isInteger(n) && n >= 0 && n <= 10) novo.quiz[id] = n;
        }
        if (estado.prefs && typeof estado.prefs === "object") novo.prefs = Object.assign(novo.prefs, estado.prefs);
        if (estado.v === 2) {
            const contas = lista(estado.contas, validaConta);
            if (contas.length) novo.contas = contas;
            const cats = lista(estado.categorias, validaCategoria);
            if (cats.length) novo.categorias = cats;
            novo.lancamentos = lista(estado.lancamentos, validaLanc);
            novo.fixas = lista(estado.fixas, validaFixa);
            novo.metas = lista(estado.metas, validaMeta);
        } else if (Array.isArray(estado.orcamento)) {
            migrarV1(estado.orcamento, novo);
        }
        return novo;
    }

    // Valida o texto de um arquivo de backup. Retorna {ok, estado} ou {ok:false, erro}
    function lerBackup(texto) {
        let obj;
        try {
            obj = JSON.parse(texto);
        } catch (e) {
            return { ok: false, erro: "O arquivo não é um backup válido do EducaFin." };
        }
        if (!obj || typeof obj !== "object" || obj.app !== "EducaFin" || !obj.dados) {
            return {ok: false, erro: "Este arquivo não parece ser um backup do EducaFin"};
        }
        return {ok: true, estado: migrar(obj.dados)}
    }

    function gerarBackup(estado) {
        return JSON.stringify({app: "EducaFin", versaoApp: "1.1.0", exportadoEm: new Date().toISOString(), dados: estado }, null, 2);
    }

    function carregar() {
        try {
            const bruto = raiz.localStorage.getItem(CHAVE);
            return migrar(bruto ? JSON.parse(bruto) : null);
        } catch (e) {
            return copiaPadrao();
        }
    }

    function salvar(estado) {
        try {
            raiz.localStorage.setItem(CHAVE, JSON.stringify(estado));
        } catch (e) {
            /* armazenamento indisponível: o app continua funcionando na sessão */
        }
    }

    raiz.Storage = { carregar, salvar, migrar, lerBackup, gerarBackup, uid, copiaPadrao, VERSAO };
    if (typeof module === "object" && module.exports) module.exports = raiz.Storage;
    
})(typeof self !== "undefined" ? self : this);