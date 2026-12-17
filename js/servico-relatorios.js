window.ServicoRelatorios = (() => {
    const canaisVenda = {
        physical: "Loja física",
        whatsapp: "WhatsApp",
        instagram: "Instagram",
        barracao: "Barracão"
    };
    const formasPagamento = {
        cash: "Dinheiro",
        pix: "Pix",
        debit: "Cartão de débito",
        credit: "Cartão de crédito",
        transfer: "Transferência",
        other: "Outro"
    };
    const tiposMovimentacao = {
        entry: "Entrada",
        exit: "Saída",
        loss: "Perda",
        adjustment: "Ajuste",
        sale: "Venda",
        saleReturn: "Estorno de venda"
    };
    const categoriasDespesa = new Map(window.ServicoFinanceiro.obterCategorias().map((categoria) => [
        categoria.valor,
        categoria.nome
    ]));
    const vendedores = ["Indiara", "Pamela", "NegoDom"];

    function validarData(data, nomeCampo) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data || ""))) {
            throw new Error(`Informe ${nomeCampo} no formato de data válido.`);
        }

        const [ano, mes, dia] = data.split("-").map(Number);
        const dataLocal = new Date(ano, mes - 1, dia);
        if (
            dataLocal.getFullYear() !== ano
            || dataLocal.getMonth() !== mes - 1
            || dataLocal.getDate() !== dia
        ) {
            throw new Error(`Informe ${nomeCampo} no formato de data válido.`);
        }
        return dataLocal;
    }

    function obterLimitesPeriodo(dataInicial, dataFinal) {
        const inicio = validarData(dataInicial, "a data inicial");
        const fim = validarData(dataFinal, "a data final");
        if (inicio.getTime() > fim.getTime()) {
            throw new Error("A data inicial não pode ser posterior à data final.");
        }
        return {
            inicio: inicio.getTime(),
            fim: new Date(fim.getFullYear(), fim.getMonth(), fim.getDate(), 23, 59, 59, 999).getTime(),
            dias: Math.round((
                Date.UTC(fim.getFullYear(), fim.getMonth(), fim.getDate())
                - Date.UTC(inicio.getFullYear(), inicio.getMonth(), inicio.getDate())
            ) / 86400000) + 1
        };
    }

    function estaNoPeriodo(data, periodo) {
        const horario = new Date(data).getTime();
        return Number.isFinite(horario) && horario >= periodo.inicio && horario <= periodo.fim;
    }

    async function obterRelatorio(dataInicial, dataFinal) {
        const periodo = obterLimitesPeriodo(dataInicial, dataFinal);
        const [vendas, itensVendidos, produtos, despesas, movimentacoes] = await Promise.all([
            window.BancoDados.listarTodos("sales"),
            window.BancoDados.listarTodos("saleItems"),
            window.BancoDados.listarProdutos(),
            window.BancoDados.listarTodos("expenses"),
            window.BancoDados.listarTodos("stockMovements")
        ]);
        const vendasDoPeriodo = vendas
            .filter((venda) => venda.status === "completed" && estaNoPeriodo(venda.date, periodo))
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const idsVendas = new Set(vendasDoPeriodo.map((venda) => venda.id));
        const itensDoPeriodo = itensVendidos.filter((item) => idsVendas.has(item.saleId));
        const produtosPorId = new Map(produtos.map((produto) => [produto.id, produto]));
        const variacoesPorId = new Map();
        produtos.forEach((produto) => {
            produto.variations.forEach((variacao) => variacoesPorId.set(variacao.id, variacao));
        });

        const vendasPorCliente = new Map();
        const vendasPorVendedor = new Map(vendedores.map((vendedor) => [
            vendedor,
            { nome: vendedor, quantidade: 0, totalCentavos: 0 }
        ]));
        const vendasPorPagamento = new Map();
        vendasDoPeriodo.forEach((venda) => {
            const nomeCliente = String(venda.customer || "").trim().replace(/\s+/g, " ") || "Não informado";
            const chaveCliente = nomeCliente.toLocaleLowerCase("pt-BR");
            const cliente = vendasPorCliente.get(chaveCliente) || {
                nome: nomeCliente,
                quantidade: 0,
                totalCentavos: 0
            };
            cliente.quantidade += 1;
            cliente.totalCentavos += Math.round((Number(venda.total) || 0) * 100);
            vendasPorCliente.set(chaveCliente, cliente);

            const nomeVendedor = vendedores.includes(venda.employee) ? venda.employee : "Não informado";
            const vendedor = vendasPorVendedor.get(nomeVendedor) || {
                nome: nomeVendedor,
                quantidade: 0,
                totalCentavos: 0
            };
            vendedor.quantidade += 1;
            vendedor.totalCentavos += Math.round((Number(venda.total) || 0) * 100);
            vendasPorVendedor.set(nomeVendedor, vendedor);

            const pagamento = vendasPorPagamento.get(venda.paymentMethod) || {
                codigo: venda.paymentMethod,
                nome: formasPagamento[venda.paymentMethod] || "Outra forma",
                quantidade: 0,
                totalCentavos: 0
            };
            pagamento.quantidade += 1;
            pagamento.totalCentavos += Math.round((Number(venda.total) || 0) * 100);
            vendasPorPagamento.set(venda.paymentMethod, pagamento);
        });

        const produtosMaisVendidos = new Map();
        const unidadesPorProduto = new Map();
        const itensAvulsosMap = new Map();
        itensDoPeriodo.forEach((item) => {
            if (item.isMisc) {
                const nome = String(item.name || "Item avulso").trim();
                const chave = nome.toLocaleLowerCase("pt-BR");
                const avulso = itensAvulsosMap.get(chave) || {
                    nome,
                    quantidade: 0,
                    totalItens: 0
                };
                avulso.quantidade += Number(item.quantity) || 0;
                avulso.totalItens += Number(item.total) || 0;
                itensAvulsosMap.set(chave, avulso);
                return;
            }
            const produto = produtosPorId.get(item.productId);
            const variacao = variacoesPorId.get(item.variationId);
            unidadesPorProduto.set(
                item.productId,
                (unidadesPorProduto.get(item.productId) || 0) + (Number(item.quantity) || 0)
            );
            const linha = produtosMaisVendidos.get(item.productId) || {
                produtoId: item.productId,
                nome: produto ? produto.name : "Produto não encontrado",
                quantidade: 0,
                totalItens: 0
            };
            linha.quantidade += Number(item.quantity) || 0;
            linha.totalItens += Number(item.total) || 0;
            produtosMaisVendidos.set(item.productId, linha);
            if (variacao && !linha.variacoes) {
                linha.variacoes = new Set();
            }
            if (variacao) {
                linha.variacoes.add(variacao.name);
            }
        });

        const despesasDoPeriodo = despesas
            .filter((despesa) => estaNoPeriodo(despesa.date, periodo))
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .map((despesa) => ({
                id: despesa.id,
                data: despesa.date,
                descricao: despesa.description,
                categoria: despesa.category,
                nomeCategoria: categoriasDespesa.get(despesa.category) || "Outra categoria",
                valor: Number(despesa.amount) || 0
            }));

        const movimentacoesDoPeriodo = movimentacoes
            .filter((movimentacao) => estaNoPeriodo(movimentacao.date, periodo))
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
            .map((movimentacao) => {
                const produto = produtosPorId.get(movimentacao.productId);
                const variacao = variacoesPorId.get(movimentacao.variationId);
                return {
                    ...movimentacao,
                    nomeProduto: produto ? produto.name : "Produto não encontrado",
                    nomeVariacao: variacao ? variacao.name : "Variação não encontrada",
                    unidade: variacao ? variacao.unit : "",
                    nomeTipo: tiposMovimentacao[movimentacao.type] || "Movimentação"
                };
            });

        const faturamentoCentavos = vendasDoPeriodo.reduce(
            (total, venda) => total + Math.round((Number(venda.total) || 0) * 100),
            0
        );
        const formaPagamentoMaisUsada = Array.from(vendasPorPagamento.values())
            .sort((a, b) => b.quantidade - a.quantidade || b.totalCentavos - a.totalCentavos || a.nome.localeCompare(b.nome, "pt-BR"))[0];
        const produtosAtivos = produtos
            .filter((produto) => (
                produto.active !== false
                && produto.variations.some((variacao) => variacao.active !== false)
            ))
            .map((produto) => ({
                produtoId: produto.id,
                nome: produto.name,
                quantidade: unidadesPorProduto.get(produto.id) || 0
            }))
            .sort((a, b) => a.quantidade - b.quantidade || a.nome.localeCompare(b.nome, "pt-BR"))
            .slice(0, 5);

        return {
            vendas: vendasDoPeriodo.map((venda) => ({
                ...venda,
                nomeCanal: canaisVenda[venda.channel] || "Não informado",
                nomeFormaPagamento: formasPagamento[venda.paymentMethod] || "Outra forma",
                itens: itensDoPeriodo
                    .filter((item) => item.saleId === venda.id)
                    .map((item) => {
                        const produto = produtosPorId.get(item.productId);
                        const variacao = variacoesPorId.get(item.variationId);
                        return {
                            ...item,
                            nomeProduto: item.isMisc ? (item.name || "Item avulso") : (produto ? produto.name : "Produto não encontrado"),
                            nomeVariacao: item.isMisc ? "Item avulso" : (variacao ? variacao.name : "Variação não encontrada")
                        };
                    })
            })),
            vendasPorCliente: Array.from(vendasPorCliente.values())
                .map((cliente) => ({ ...cliente, total: cliente.totalCentavos / 100 }))
                .sort((a, b) => b.totalCentavos - a.totalCentavos || a.nome.localeCompare(b.nome, "pt-BR")),
            vendasPorVendedor: Array.from(vendasPorVendedor.values())
                .map((vendedor) => ({ ...vendedor, total: vendedor.totalCentavos / 100 })),
            mediaVendasPorDia: vendasDoPeriodo.length / periodo.dias,
            diasNoPeriodo: periodo.dias,
            faturamentoMedioPorDia: faturamentoCentavos / periodo.dias / 100,
            formaPagamentoMaisUsada: formaPagamentoMaisUsada
                ? { ...formaPagamentoMaisUsada, total: formaPagamentoMaisUsada.totalCentavos / 100 }
                : null,
            produtosMenosVendidos: produtosAtivos,
            produtosMaisVendidos: Array.from(produtosMaisVendidos.values())
                .map((produto) => ({
                    ...produto,
                    variacoes: Array.from(produto.variacoes || [])
                }))
                .sort((a, b) => b.quantidade - a.quantidade || a.nome.localeCompare(b.nome, "pt-BR")),
            itensAvulsos: Array.from(itensAvulsosMap.values())
                .sort((a, b) => b.quantidade - a.quantidade || a.nome.localeCompare(b.nome, "pt-BR")),
            despesas: despesasDoPeriodo,
            movimentacoes: movimentacoesDoPeriodo
        };
    }

    function campoCSV(valor) {
        let texto = String(valor ?? "");
        if (/^[=+\-@]/.test(texto)) {
            texto = `'${texto}`;
        }
        return `"${texto.replace(/"/g, '""')}"`;
    }

    function numeroCSV(valor) {
        return Number(valor || 0).toFixed(2).replace(".", ",");
    }

    function obterDataISO(data) {
        const ano = data.getFullYear();
        const mes = String(data.getMonth() + 1).padStart(2, "0");
        const dia = String(data.getDate()).padStart(2, "0");
        return `${ano}-${mes}-${dia}`;
    }

    async function obterIndicadoresPainel() {
        const hoje = new Date();
        const dataHoje = obterDataISO(hoje);
        const inicioMes = obterDataISO(new Date(hoje.getFullYear(), hoje.getMonth(), 1));
        const [resumoMes, vendas, visaoEstoque, fiados, orcamentos] = await Promise.all([
            window.ServicoFinanceiro.resumirPeriodo(inicioMes, dataHoje),
            window.BancoDados.listarTodos("sales"),
            window.ServicoEstoque.obterVisaoGeral(),
            window.BancoDados.listarTodos("fiados"),
            window.BancoDados.listarTodos("quotes")
        ]);
        const vendasHoje = vendas
            .filter((venda) => (
                venda.status === "completed"
                && obterDataISO(new Date(venda.date)) === dataHoje
            ))
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
        const faturamentoHojeCentavos = vendasHoje.reduce(
            (total, venda) => total + Math.round((Number(venda.total) || 0) * 100),
            0
        );

        const fiadosPendentes = fiados.filter((fiado) => fiado.status !== "pago");
        const totalFiado = fiadosPendentes.reduce((total, fiado) => (
            total + Math.max(0, Number(fiado.total || 0) - Number(fiado.paid || 0))
        ), 0);
        const orcamentosPendentes = orcamentos.filter((orcamento) => orcamento.status !== "convertido");

        return {
            quantidadeVendasHoje: vendasHoje.length,
            faturamentoHoje: faturamentoHojeCentavos / 100,
            vendasRecentesHoje: vendasHoje.slice(0, 5).map((venda) => ({
                hora: new Date(venda.date).toLocaleTimeString("pt-BR", {
                    hour: "2-digit",
                    minute: "2-digit"
                }),
                cliente: venda.customer || "Cliente não informado",
                total: Number(venda.total) || 0
            })),
            faturamentoMes: resumoMes.faturamento,
            quantidadeVendasMes: resumoMes.quantidadeVendas,
            despesasMes: resumoMes.despesasTotais,
            despesasOperacionaisMes: resumoMes.despesasOperacionais,
            comprasMercadoriaMes: resumoMes.comprasMercadoria,
            lucroBrutoEstimado: resumoMes.lucroBrutoEstimado,
            custosIndisponiveis: resumoMes.custosIndisponiveis,
            alertasEstoque: visaoEstoque.alerts,
            totalFiadoPendente: totalFiado,
            quantidadeFiadosPendentes: fiadosPendentes.length,
            quantidadeOrcamentosPendentes: orcamentosPendentes.length,
            orcamentosPendentes: orcamentosPendentes.slice(0, 5)
        };
    }

    function gerarCSVVendas(vendas) {
        const linhas = [
            ["Data e hora", "Cliente", "Vendedor", "Canal", "Forma de pagamento", "Subtotal", "Desconto (%)", "Desconto (R$)", "Total"]
        ];
        vendas.forEach((venda) => {
            linhas.push([
                new Date(venda.date).toLocaleString("pt-BR"),
                venda.customer || "Não informado",
                venda.employee || "Não informado",
                venda.nomeCanal.toLocaleUpperCase("pt-BR"),
                venda.nomeFormaPagamento,
                numeroCSV(venda.subtotal),
                numeroCSV(venda.discountPercent),
                numeroCSV(venda.discountAmount),
                numeroCSV(venda.total)
            ]);
        });
        return `\uFEFF${linhas.map((linha) => linha.map(campoCSV).join(";")).join("\r\n")}`;
    }

    return {
        obterIndicadoresPainel,
        obterRelatorio,
        gerarCSVVendas
    };
})();
