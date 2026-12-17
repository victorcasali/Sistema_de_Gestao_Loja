window.TelaRelatorios = (() => {
    const tamanhoPagina = 15;
    let raiz;
    let dadosRelatorio;
    let paginaVendas = 1;
    let paginaDespesas = 1;
    let paginaMovimentacoes = 1;
    const filtrosTabelas = {
        clientes: "",
        vendedores: "",
        produtos: "",
        produtosMenos: "",
        itensAvulsos: "",
        vendas: "",
        despesas: "",
        movimentacoes: ""
    };
    const ordenacoesTabelas = {};

    function escaparHTML(valor) {
        const elemento = document.createElement("span");
        elemento.textContent = String(valor ?? "");
        return elemento.innerHTML;
    }

    function formatarMoeda(valor) {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL"
        }).format(Number(valor) || 0);
    }

    function formatarNumero(valor, casasDecimais) {
        return new Intl.NumberFormat("pt-BR", {
            minimumFractionDigits: casasDecimais,
            maximumFractionDigits: casasDecimais
        }).format(Number(valor) || 0);
    }

    function formatarQuantidade(valor) {
        return new Intl.NumberFormat("pt-BR", {
            maximumFractionDigits: 3
        }).format(Number(valor) || 0);
    }

    function formatarData(valor, incluirHora) {
        return new Intl.DateTimeFormat("pt-BR", incluirHora
            ? { dateStyle: "short", timeStyle: "short" }
            : { dateStyle: "short" }).format(new Date(valor));
    }

    function montarEstrutura() {
        const hoje = new Date();
        const primeiroDia = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
        raiz.innerHTML = `
            <section class="cabecalho-pagina">
                <div>
                    <p class="rotulo-superior">CONSULTAS DA LOJA</p>
                    <h1>Relatórios</h1>
                    <p class="descricao-pagina">Consulte vendas, produtos, despesas e movimentações usando os registros da loja.</p>
                </div>
            </section>

            <section class="painel-relatorios painel-periodo-relatorios" aria-labelledby="titulo-periodo-relatorios">
                <div class="cabecalho-secao-relatorios">
                    <div>
                        <h2 id="titulo-periodo-relatorios">Período do relatório</h2>
                        <p>As datas escolhidas são aplicadas a todas as tabelas abaixo.</p>
                    </div>
                </div>
                <form id="formulario-periodo-relatorios" class="formulario-periodo-relatorios">
                    <label class="campo-formulario">
                        <span>Data inicial</span>
                        <input id="relatorios-data-inicial" type="date" required>
                    </label>
                    <label class="campo-formulario">
                        <span>Data final</span>
                        <input id="relatorios-data-final" type="date" required>
                    </label>
                    <button class="botao-secundario" type="submit">Atualizar relatórios</button>
                    <button id="exportar-csv-vendas" class="botao-principal" type="button" disabled>Exportar vendas para CSV</button>
                </form>
            </section>

            <div id="mensagem-relatorios" class="mensagem-relatorios" role="status"></div>
            <section class="grade-resumo-relatorios" aria-label="Resumo do período">
                <article class="cartao-resumo-relatorio">
                    <span>Vendas concluídas</span><strong id="resumo-quantidade-vendas">—</strong>
                </article>
                <article class="cartao-resumo-relatorio">
                    <span>Faturamento</span><strong id="resumo-faturamento-vendas">—</strong>
                </article>
                <article class="cartao-resumo-relatorio">
                    <span>Despesas registradas</span><strong id="resumo-valor-despesas">—</strong>
                </article>
                <article class="cartao-resumo-relatorio">
                    <span>Movimentações</span><strong id="resumo-quantidade-movimentacoes">—</strong>
                </article>
                <article class="cartao-resumo-relatorio">
                    <span>Média de vendas por dia</span><strong id="resumo-media-vendas-dia">—</strong>
                    <small id="resumo-faturamento-medio-dia"></small>
                </article>
                <article class="cartao-resumo-relatorio">
                    <span>Pagamento mais usado</span><strong id="resumo-pagamento-usado">—</strong>
                    <small id="resumo-quantidade-pagamento"></small>
                </article>
            </section>

            <div class="grade-relatorios">
                <section class="painel-relatorios" aria-labelledby="titulo-vendas-clientes">
                    <div class="cabecalho-secao-relatorios"><div><h2 id="titulo-vendas-clientes">Vendas por cliente</h2><p>Clientes com maior faturamento no período.</p></div></div>
                    ${window.InteracaoTabelas.criarFiltro("clientes", filtrosTabelas.clientes, "Filtrar clientes")}
                    <div id="relatorio-vendas-clientes"></div>
                </section>
                <section class="painel-relatorios" aria-labelledby="titulo-produtos-vendidos">
                    <div class="cabecalho-secao-relatorios"><div><h2 id="titulo-produtos-vendidos">Produtos mais vendidos</h2><p>Ordenados pela quantidade vendida no período.</p></div></div>
                    ${window.InteracaoTabelas.criarFiltro("produtos", filtrosTabelas.produtos, "Filtrar produtos")}
                    <div id="relatorio-produtos-vendidos"></div>
                </section>
                <section class="painel-relatorios" aria-labelledby="titulo-vendas-vendedor">
                    <div class="cabecalho-secao-relatorios"><div><h2 id="titulo-vendas-vendedor">Vendas por vendedor</h2><p>Quantidade e faturamento de cada vendedor.</p></div></div>
                    ${window.InteracaoTabelas.criarFiltro("vendedores", filtrosTabelas.vendedores, "Filtrar vendedores")}
                    <div id="relatorio-vendas-vendedor"></div>
                </section>
                <section class="painel-relatorios" aria-labelledby="titulo-produtos-menos-vendidos">
                    <div class="cabecalho-secao-relatorios"><div><h2 id="titulo-produtos-menos-vendidos">Produtos menos vendidos</h2><p>Até cinco produtos ativos com menos unidades; inclui produtos sem venda.</p></div></div>
                    ${window.InteracaoTabelas.criarFiltro("produtosMenos", filtrosTabelas.produtosMenos, "Filtrar produtos")}
                    <div id="relatorio-produtos-menos-vendidos"></div>
                </section>
                <section class="painel-relatorios" aria-labelledby="titulo-itens-avulsos">
                    <div class="cabecalho-secao-relatorios"><div><h2 id="titulo-itens-avulsos">Itens avulsos vendidos</h2><p>Produtos informados sem cadastro no catálogo.</p></div></div>
                    ${window.InteracaoTabelas.criarFiltro("itensAvulsos", filtrosTabelas.itensAvulsos, "Filtrar itens avulsos")}
                    <div id="relatorio-itens-avulsos"></div>
                </section>
            </div>

            <section class="painel-relatorios painel-tabela-relatorio" aria-labelledby="titulo-vendas-periodo">
                <div class="cabecalho-secao-relatorios"><div><h2 id="titulo-vendas-periodo">Vendas no período</h2><p>Valores finais já consideram os descontos.</p></div></div>
                ${window.InteracaoTabelas.criarFiltro("vendas", filtrosTabelas.vendas, "Filtrar vendas")}
                <div id="relatorio-vendas-periodo"></div>
            </section>
            <section class="painel-relatorios painel-tabela-relatorio" aria-labelledby="titulo-despesas-periodo">
                <div class="cabecalho-secao-relatorios"><div><h2 id="titulo-despesas-periodo">Despesas no período</h2><p>Compras de mercadorias aparecem aqui como despesas registradas.</p></div></div>
                ${window.InteracaoTabelas.criarFiltro("despesas", filtrosTabelas.despesas, "Filtrar despesas")}
                <div id="relatorio-despesas-periodo"></div>
            </section>
            <section class="painel-relatorios painel-tabela-relatorio" aria-labelledby="titulo-movimentacoes-periodo">
                <div class="cabecalho-secao-relatorios"><div><h2 id="titulo-movimentacoes-periodo">Movimentações de estoque</h2>                <p>Inclui entradas, saídas, perdas, ajustes, vendas e estornos.</p></div></div>
                ${window.InteracaoTabelas.criarFiltro("movimentacoes", filtrosTabelas.movimentacoes, "Filtrar movimentações")}
                <div id="relatorio-movimentacoes-periodo"></div>
            </section>
            <footer class="rodape-pagina">Os relatórios consultam somente os dados salvos neste dispositivo.</footer>
        `;

        raiz.querySelector("#relatorios-data-inicial").value = obterDataISO(primeiroDia);
        raiz.querySelector("#relatorios-data-final").value = obterDataISO(hoje);
        raiz.querySelector("#formulario-periodo-relatorios").addEventListener("submit", (evento) => {
            evento.preventDefault();
            atualizarRelatorios();
        });
        raiz.querySelector("#exportar-csv-vendas").addEventListener("click", exportarCSV);
        raiz.addEventListener("click", trocarPagina);
        raiz.addEventListener("input", filtrarTabela);
    }

    function obterDataISO(data) {
        const ano = data.getFullYear();
        const mes = String(data.getMonth() + 1).padStart(2, "0");
        const dia = String(data.getDate()).padStart(2, "0");
        return `${ano}-${mes}-${dia}`;
    }

    function exibirVazio(mensagem) {
        return `<div class="estado-vazio-relatorio"><strong>${mensagem}</strong></div>`;
    }

    function obterLinhasFiltradas(tipo, linhas) {
        const ordenacao = ordenacoesTabelas[tipo] || {};
        return window.InteracaoTabelas.filtrarEOrdenar(
            linhas,
            filtrosTabelas[tipo],
            ordenacao.coluna,
            ordenacao.direcao || "asc"
        );
    }

    function renderizarTabelaResumo(seletor, cabecalhos, linhas, tipo, mensagemVazia) {
        const linhasVisiveis = obterLinhasFiltradas(tipo, linhas);
        raiz.querySelector(seletor).innerHTML = linhasVisiveis.length
            ? `
                <div class="area-tabela-relatorios">
                    <table class="tabela-relatorios">
                        <thead><tr>${window.InteracaoTabelas.criarCabecalhos(
                            cabecalhos,
                            tipo,
                            (ordenacoesTabelas[tipo] || {}).coluna,
                            (ordenacoesTabelas[tipo] || {}).direcao || "asc"
                        )}</tr></thead>
                        <tbody>${linhasVisiveis.join("")}</tbody>
                    </table>
                </div>
            `
            : exibirVazio(mensagemVazia);
    }

    function exibirTabela(cabecalhos, linhas, pagina, tipo) {
        const linhasFiltradas = obterLinhasFiltradas(tipo, linhas);
        if (linhasFiltradas.length === 0) {
            return exibirVazio("Nenhum registro encontrado neste período.");
        }

        const quantidadePaginas = Math.ceil(linhasFiltradas.length / tamanhoPagina);
        const paginaAtual = Math.min(pagina, quantidadePaginas);
        const inicio = (paginaAtual - 1) * tamanhoPagina;
        const linhasVisiveis = linhasFiltradas.slice(inicio, inicio + tamanhoPagina);
        return `
            <div class="area-tabela-relatorios">
                <table class="tabela-relatorios">
                    <thead><tr>${window.InteracaoTabelas.criarCabecalhos(
                        cabecalhos,
                        tipo,
                        (ordenacoesTabelas[tipo] || {}).coluna,
                        (ordenacoesTabelas[tipo] || {}).direcao || "asc"
                    )}</tr></thead>
                    <tbody>${linhasVisiveis.join("")}</tbody>
                </table>
            </div>
            <nav class="paginacao-relatorios" aria-label="Paginação do relatório">
                <span>Mostrando ${inicio + 1}–${Math.min(inicio + tamanhoPagina, linhasFiltradas.length)} de ${linhasFiltradas.length}</span>
                <div>
                    <button class="botao-secundario" type="button" data-pagina-relatorio="${tipo}" data-direcao="-1" ${paginaAtual <= 1 ? "disabled" : ""}>Anterior</button>
                    <span>Página ${paginaAtual} de ${quantidadePaginas}</span>
                    <button class="botao-secundario" type="button" data-pagina-relatorio="${tipo}" data-direcao="1" ${paginaAtual >= quantidadePaginas ? "disabled" : ""}>Próxima</button>
                </div>
            </nav>
        `;
    }

    function renderizarResumo(dados) {
        const faturamento = dados.vendas.reduce((soma, venda) => soma + (Number(venda.total) || 0), 0);
        const totalDespesas = dados.despesas.reduce((soma, despesa) => soma + despesa.valor, 0);
        raiz.querySelector("#resumo-quantidade-vendas").textContent = String(dados.vendas.length);
        raiz.querySelector("#resumo-faturamento-vendas").textContent = formatarMoeda(faturamento);
        raiz.querySelector("#resumo-valor-despesas").textContent = formatarMoeda(totalDespesas);
        raiz.querySelector("#resumo-quantidade-movimentacoes").textContent = String(dados.movimentacoes.length);
        raiz.querySelector("#resumo-media-vendas-dia").textContent = formatarNumero(dados.mediaVendasPorDia, 1);
        raiz.querySelector("#resumo-faturamento-medio-dia").textContent =
            `${formatarMoeda(dados.faturamentoMedioPorDia)} por dia em ${dados.diasNoPeriodo} dias.`;
        const pagamento = dados.formaPagamentoMaisUsada;
        raiz.querySelector("#resumo-pagamento-usado").textContent = pagamento ? pagamento.nome : "Sem dados";
        raiz.querySelector("#resumo-quantidade-pagamento").textContent = pagamento
            ? `${pagamento.quantidade} ${pagamento.quantidade === 1 ? "venda" : "vendas"} no período.`
            : "Nenhuma venda registrada no período.";
        raiz.querySelector("#exportar-csv-vendas").disabled = dados.vendas.length === 0;
    }

    function renderizarClientes(clientes) {
        const linhas = clientes.slice(0, 10).map((cliente) => `
            <tr><td>${escaparHTML(cliente.nome)}</td><td>${cliente.quantidade}</td><td>${formatarMoeda(cliente.total)}</td></tr>
        `);
        renderizarTabelaResumo(
            "#relatorio-vendas-clientes",
            ["Cliente", "Vendas", "Faturamento"],
            linhas,
            "clientes",
            "Nenhuma venda registrada neste período."
        );
    }

    function renderizarVendedores(vendedores) {
        if (!vendedores.some((vendedor) => vendedor.quantidade > 0)) {
            raiz.querySelector("#relatorio-vendas-vendedor").innerHTML =
                exibirVazio("Nenhuma venda registrada neste período.");
            return;
        }
        const linhas = vendedores.map((vendedor) => `
            <tr><td>${escaparHTML(vendedor.nome)}</td><td>${vendedor.quantidade}</td><td>${formatarMoeda(vendedor.total)}</td></tr>
        `);
        renderizarTabelaResumo(
            "#relatorio-vendas-vendedor",
            ["Vendedor", "Vendas", "Faturamento"],
            linhas,
            "vendedores",
            "Nenhuma venda registrada neste período."
        );
    }

    function renderizarProdutos(produtos) {
        const linhas = produtos.slice(0, 10).map((produto) => `
            <tr><td>${escaparHTML(produto.nome)}<small>${escaparHTML(produto.variacoes.join(", "))}</small></td><td>${formatarQuantidade(produto.quantidade)}</td><td>${formatarMoeda(produto.totalItens)}</td></tr>
        `);
        renderizarTabelaResumo(
            "#relatorio-produtos-vendidos",
            ["Produto", "Quantidade", "Subtotal dos itens"],
            linhas,
            "produtos",
            "Nenhum produto foi vendido neste período."
        );
    }

    function renderizarItensAvulsos(itens) {
        const linhas = itens.map((item) => `
            <tr><td>${escaparHTML(item.nome)}</td><td>${formatarQuantidade(item.quantidade)}</td><td>${formatarMoeda(item.totalItens)}</td></tr>
        `);
        renderizarTabelaResumo(
            "#relatorio-itens-avulsos",
            ["Item avulso", "Quantidade", "Subtotal"],
            linhas,
            "itensAvulsos",
            "Nenhum item avulso foi vendido neste período."
        );
    }

    function renderizarProdutosMenosVendidos(produtos) {
        const linhas = produtos.map((produto) => `
            <tr><td>${escaparHTML(produto.nome)}</td><td>${formatarQuantidade(produto.quantidade)}</td></tr>
        `);
        renderizarTabelaResumo(
            "#relatorio-produtos-menos-vendidos",
            ["Produto", "Unidades vendidas"],
            linhas,
            "produtosMenos",
            "Nenhum produto ativo com variações disponível para analisar."
        );
    }

    function renderizarDespesas(despesas) {
        const linhas = despesas.map((despesa) => `
            <tr><td>${escaparHTML(formatarData(despesa.data, false))}</td><td>${escaparHTML(despesa.descricao)}<small>${escaparHTML(despesa.nomeCategoria || despesa.categoria)}</small></td><td>${formatarMoeda(despesa.valor)}</td></tr>
        `);
        raiz.querySelector("#relatorio-despesas-periodo").innerHTML = exibirTabela(
            ["Data", "Descrição e categoria", "Valor"],
            linhas,
            paginaDespesas,
            "despesas"
        );
    }

    function renderizarMovimentacoes(movimentacoes) {
        const linhas = movimentacoes.map((movimentacao) => {
            const quantidade = movimentacao.type === "adjustment"
                ? `${Number(movimentacao.previousQuantity)} → ${Number(movimentacao.newQuantity)}`
                : `${movimentacao.type === "entry" || movimentacao.type === "saleReturn" ? "+" : "−"}${Number(movimentacao.quantity)} ${escaparHTML(movimentacao.unidade)}`;
            return `<tr><td>${escaparHTML(formatarData(movimentacao.date, true))}</td><td>${escaparHTML(movimentacao.nomeProduto)}<small>${escaparHTML(movimentacao.nomeVariacao)}</small></td><td>${escaparHTML(movimentacao.nomeTipo)}</td><td>${quantidade}</td><td>${escaparHTML(movimentacao.reason)}</td></tr>`;
        });
        raiz.querySelector("#relatorio-movimentacoes-periodo").innerHTML = exibirTabela(
            ["Data e hora", "Produto e variação", "Tipo", "Quantidade", "Motivo"],
            linhas,
            paginaMovimentacoes,
            "movimentacoes"
        );
    }

    function renderizarRelatorio(dados) {
        dadosRelatorio = dados;
        renderizarResumo(dados);
        renderizarClientes(dados.vendasPorCliente);
        renderizarVendedores(dados.vendasPorVendedor);
        renderizarProdutos(dados.produtosMaisVendidos);
        renderizarProdutosMenosVendidos(dados.produtosMenosVendidos);
        renderizarItensAvulsos(dados.itensAvulsos || []);
        raiz.querySelector("#relatorio-vendas-periodo").innerHTML = exibirTabela(
            ["Data e hora", "Cliente e itens", "Canal", "Pagamento", "Vendedor", "Total"],
            dados.vendas.map((venda) => {
                const itens = venda.itens.map((item) => `${item.nomeProduto} — ${item.nomeVariacao} × ${item.quantity}`).join("; ");
                return `<tr><td>${escaparHTML(formatarData(venda.date, true))}</td><td>${escaparHTML(venda.customer || "Não informado")}<small>${escaparHTML(itens)}</small></td><td>${escaparHTML(venda.nomeCanal.toLocaleUpperCase("pt-BR"))}</td><td>${escaparHTML(venda.nomeFormaPagamento)}</td><td>${escaparHTML(venda.employee || "Não informado")}</td><td>${formatarMoeda(venda.total)}</td></tr>`;
            }),
            paginaVendas,
            "vendas"
        );
        renderizarDespesas(dados.despesas);
        renderizarMovimentacoes(dados.movimentacoes);
    }

    async function atualizarRelatorios() {
        const inicio = raiz.querySelector("#relatorios-data-inicial").value;
        const fim = raiz.querySelector("#relatorios-data-final").value;
        const botao = raiz.querySelector("#formulario-periodo-relatorios button[type='submit']");
        botao.disabled = true;
        raiz.querySelector("#mensagem-relatorios").textContent = "";
        try {
            const dados = await window.ServicoRelatorios.obterRelatorio(inicio, fim);
            paginaVendas = 1;
            paginaDespesas = 1;
            paginaMovimentacoes = 1;
            Object.keys(filtrosTabelas).forEach((tipo) => {
                filtrosTabelas[tipo] = "";
                delete ordenacoesTabelas[tipo];
            });
            raiz.querySelectorAll("[data-table-filter]").forEach((input) => {
                input.value = "";
            });
            renderizarRelatorio(dados);
        } catch (erro) {
            raiz.querySelector("#mensagem-relatorios").textContent = erro.message || "Não foi possível gerar os relatórios.";
        } finally {
            botao.disabled = false;
        }
    }

    function trocarPagina(evento) {
        const sortButton = evento.target.closest("[data-table-sort]");
        if (sortButton) {
            const tipo = sortButton.dataset.tableSort;
            const coluna = Number(sortButton.dataset.sortColumn);
            const atual = ordenacoesTabelas[tipo] || {};
            ordenacoesTabelas[tipo] = {
                coluna,
                direcao: atual.coluna === coluna && atual.direcao === "asc" ? "desc" : "asc"
            };
            if (tipo === "vendas") paginaVendas = 1;
            if (tipo === "despesas") paginaDespesas = 1;
            if (tipo === "movimentacoes") paginaMovimentacoes = 1;
            renderizarRelatorio(dadosRelatorio);
            return;
        }

        const botao = evento.target.closest("[data-pagina-relatorio]");
        if (!botao || !dadosRelatorio) {
            return;
        }
        const direcao = Number(botao.dataset.direcao);
        if (botao.dataset.paginaRelatorio === "vendas") {
            paginaVendas += direcao;
        } else if (botao.dataset.paginaRelatorio === "despesas") {
            paginaDespesas += direcao;
        } else if (botao.dataset.paginaRelatorio === "movimentacoes") {
            paginaMovimentacoes += direcao;
        }
        renderizarRelatorio(dadosRelatorio);
    }

    function filtrarTabela(evento) {
        const input = evento.target.closest("[data-table-filter]");
        if (!input || !Object.prototype.hasOwnProperty.call(filtrosTabelas, input.dataset.tableFilter)) {
            return;
        }
        const tipo = input.dataset.tableFilter;
        filtrosTabelas[tipo] = input.value;
        if (!dadosRelatorio) {
            return;
        }
        if (tipo === "vendas") paginaVendas = 1;
        if (tipo === "despesas") paginaDespesas = 1;
        if (tipo === "movimentacoes") paginaMovimentacoes = 1;
        renderizarRelatorio(dadosRelatorio);
    }

    function exportarCSV() {
        if (!dadosRelatorio || dadosRelatorio.vendas.length === 0) {
            raiz.querySelector("#mensagem-relatorios").textContent = "Não há vendas neste período para exportar.";
            return;
        }
        const csv = window.ServicoRelatorios.gerarCSVVendas(dadosRelatorio.vendas);
        const arquivo = new Blob([csv], { type: "text/csv;charset=utf-8" });
        const endereco = URL.createObjectURL(arquivo);
        const link = document.createElement("a");
        link.href = endereco;
        link.download = `vendas-${raiz.querySelector("#relatorios-data-inicial").value}-${raiz.querySelector("#relatorios-data-final").value}.csv`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(endereco), 1000);
    }

    async function montar(conteiner) {
        raiz = conteiner;
        montarEstrutura();
        await atualizarRelatorios();
    }

    function desmontar() {
        raiz = undefined;
        dadosRelatorio = undefined;
    }

    return { montar, desmontar };
})();
