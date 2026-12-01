window.ServicoFinanceiro = (() => {
    const categoriasDespesa = [
        { valor: "aluguel", nome: "Aluguel" },
        { valor: "agua", nome: "Água" },
        { valor: "energia", nome: "Energia" },
        { valor: "internet", nome: "Internet e telefone" },
        { valor: "salarios", nome: "Salários" },
        { valor: "taxas", nome: "Impostos e taxas" },
        { valor: "marketing", nome: "Marketing" },
        { valor: "manutencao", nome: "Manutenção" },
        { valor: "transporte", nome: "Transporte" },
        { valor: "compra-mercadoria", nome: "Compra de mercadoria (informativo)" },
        { valor: "outras", nome: "Outras despesas" }
    ];
    const categoriasPorValor = new Map(categoriasDespesa.map((categoria) => [
        categoria.valor,
        categoria.nome
    ]));

    function validarData(data, nomeCampo) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(String(data || ""))) {
            throw new Error(`Informe ${nomeCampo} no formato de data válido.`);
        }

        const [ano, mes, dia] = data.split("-").map(Number);
        const dataLocal = new Date(ano, mes - 1, dia);
        if (
            Number.isNaN(dataLocal.getTime())
            || dataLocal.getFullYear() !== ano
            || dataLocal.getMonth() !== mes - 1
            || dataLocal.getDate() !== dia
        ) {
            throw new Error(`Informe ${nomeCampo} no formato de data válido.`);
        }
        return dataLocal;
    }

    function paraCentavos(valor, nomeCampo) {
        const numero = Number(valor);
        const centavos = Math.round(numero * 100);
        if (!Number.isFinite(numero) || !Number.isSafeInteger(centavos)) {
            throw new Error(`O valor de ${nomeCampo} não é válido.`);
        }
        return centavos;
    }

    function validarPeriodo(dataInicial, dataFinal) {
        const inicio = validarData(dataInicial, "a data inicial");
        const fim = validarData(dataFinal, "a data final");
        if (inicio.getTime() > fim.getTime()) {
            throw new Error("A data inicial não pode ser posterior à data final.");
        }
        return {
            inicio: inicio.getTime(),
            fim: new Date(`${dataFinal}T23:59:59.999`).getTime()
        };
    }

    function obterCategorias() {
        return categoriasDespesa.map((categoria) => ({ ...categoria }));
    }

    async function registrarDespesa(dados) {
        const descricao = String(dados.descricao || "").trim();
        const categoria = String(dados.categoria || "");
        const data = validarData(dados.data, "a data da despesa");
        const valorCentavos = paraCentavos(dados.valor, "despesa");

        if (!descricao || descricao.length > 160) {
            throw new Error("A descrição deve ter entre 1 e 160 caracteres.");
        }
        if (!categoriasPorValor.has(categoria)) {
            throw new Error("Selecione uma categoria válida para a despesa.");
        }
        if (valorCentavos <= 0) {
            throw new Error("O valor da despesa deve ser maior que zero.");
        }

        return window.BancoDados.salvarDespesa({
            data: new Date(`${dados.data}T12:00:00`).toISOString(),
            descricao,
            categoria,
            valor: valorCentavos / 100
        });
    }

    async function resumirPeriodo(dataInicial, dataFinal) {
        const periodo = validarPeriodo(dataInicial, dataFinal);
        const [vendas, itensVendidos, produtos, despesas] = await Promise.all([
            window.BancoDados.listarTodos("sales"),
            window.BancoDados.listarTodos("saleItems"),
            window.BancoDados.listarProdutos(),
            window.BancoDados.listarTodos("expenses")
        ]);
        const vendasDoPeriodo = vendas.filter((venda) => (
            venda.status === "completed"
            && new Date(venda.date).getTime() >= periodo.inicio
            && new Date(venda.date).getTime() <= periodo.fim
        ));
        const identificadoresVendas = new Set(vendasDoPeriodo.map((venda) => venda.id));
        const itensDoPeriodo = itensVendidos.filter((item) => identificadoresVendas.has(item.saleId));
        const variacoesPorId = new Map();
        produtos.forEach((produto) => {
            produto.variations.forEach((variacao) => variacoesPorId.set(variacao.id, variacao));
        });

        let faturamentoCentavos = 0;
        vendasDoPeriodo.forEach((venda) => {
            faturamentoCentavos += paraCentavos(venda.total, "faturamento");
        });

        let custoMercadoriasCentavos = 0;
        let usaCustoAtual = false;
        let custosIndisponiveis = 0;
        itensDoPeriodo.forEach((item) => {
            let custoUnitario;
            if (item.unitCost !== undefined && item.unitCost !== null) {
                custoUnitario = Number(item.unitCost);
            } else {
                const variacao = variacoesPorId.get(item.variationId);
                if (!variacao) {
                    custosIndisponiveis += 1;
                    return;
                }
                custoUnitario = Number(variacao.cost);
                usaCustoAtual = true;
            }

            if (!Number.isFinite(custoUnitario) || custoUnitario < 0) {
                custosIndisponiveis += 1;
                return;
            }
            custoMercadoriasCentavos += paraCentavos(
                Number(item.quantity) * custoUnitario,
                "custo dos produtos vendidos"
            );
        });

        const despesasDoPeriodo = despesas
            .filter((despesa) => (
                new Date(despesa.date).getTime() >= periodo.inicio
                && new Date(despesa.date).getTime() <= periodo.fim
            ))
            .sort((primeira, segunda) => new Date(segunda.date) - new Date(primeira.date));
        let despesasOperacionaisCentavos = 0;
        let comprasMercadoriaCentavos = 0;
        let despesasTotaisCentavos = 0;
        despesasDoPeriodo.forEach((despesa) => {
            const valorCentavos = paraCentavos(despesa.amount, "despesa");
            despesasTotaisCentavos += valorCentavos;
            if (despesa.category === "compra-mercadoria") {
                comprasMercadoriaCentavos += valorCentavos;
            } else {
                despesasOperacionaisCentavos += valorCentavos;
            }
        });

        const lucroBrutoCentavos = custosIndisponiveis === 0
            ? faturamentoCentavos - custoMercadoriasCentavos
            : null;

        return {
            despesas: despesasDoPeriodo.map((despesa) => ({
                id: despesa.id,
                data: despesa.date,
                descricao: despesa.description,
                categoria: despesa.category,
                nomeCategoria: categoriasPorValor.get(despesa.category) || "Outra categoria",
                valor: despesa.amount
            })),
            quantidadeVendas: vendasDoPeriodo.length,
            quantidadeDespesas: despesasDoPeriodo.length,
            faturamento: faturamentoCentavos / 100,
            custoMercadoriasVendidas: custoMercadoriasCentavos / 100,
            lucroBrutoEstimado: lucroBrutoCentavos === null ? null : lucroBrutoCentavos / 100,
            despesasOperacionais: despesasOperacionaisCentavos / 100,
            despesasTotais: despesasTotaisCentavos / 100,
            comprasMercadoria: comprasMercadoriaCentavos / 100,
            resultadoOperacionalEstimado: lucroBrutoCentavos === null
                ? null
                : (lucroBrutoCentavos - despesasOperacionaisCentavos) / 100,
            usaCustoAtual,
            custosIndisponiveis
        };
    }

    return {
        obterCategorias,
        registrarDespesa,
        resumirPeriodo
    };
})();

