window.ServicoOperacional = (() => {
    const limparTexto = (valor) => String(valor || "").trim();

    function gerarId(prefixo) {
        return `${prefixo}-${window.BancoDados.gerarId()}`;
    }

    function numero(valor) {
        const convertido = Number(valor);
        return Number.isFinite(convertido) ? convertido : 0;
    }

    async function listar(nomeArmazenamento) {
        const registros = await window.BancoDados.listarTodos(nomeArmazenamento);
        return registros.sort((a, b) => String(b.createdAt || b.openedAt || "").localeCompare(String(a.createdAt || a.openedAt || "")));
    }

    async function salvarCliente(dados) {
        const nome = limparTexto(dados.name);
        if (!nome) {
            throw new Error("Informe o nome do cliente.");
        }
        const existente = dados.id ? await window.BancoDados.listarTodos("customers") : [];
        const clienteExistente = existente.find((cliente) => cliente.id === dados.id);
        const cliente = {
            id: dados.id || gerarId("cli"),
            name: nome,
            phone: limparTexto(dados.phone).replace(/\D/g, ""),
            cpf: limparTexto(dados.cpf),
            notes: limparTexto(dados.notes),
            cashback: numero(clienteExistente ? clienteExistente.cashback : dados.cashback),
            createdAt: clienteExistente ? clienteExistente.createdAt : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        await window.BancoDados.salvarRegistro("customers", cliente);
        return cliente;
    }

    async function salvarOrcamento(dados) {
        if (!dados.items || dados.items.length === 0) {
            throw new Error("Adicione pelo menos um item ao orçamento.");
        }
        const itens = dados.items.map((item) => ({
            productId: limparTexto(item.productId),
            name: limparTexto(item.name),
            quantity: numero(item.quantity),
            unitPrice: numero(item.unitPrice)
        })).filter((item) => item.name && item.quantity > 0);
        if (itens.length === 0) {
            throw new Error("Informe itens válidos no orçamento.");
        }
        const subtotal = itens.reduce((total, item) => total + item.quantity * item.unitPrice, 0);
        const desconto = Math.max(0, numero(dados.discount));
        const existente = dados.id
            ? (await listar("quotes")).find((orcamento) => orcamento.id === dados.id)
            : undefined;
        const orcamento = {
            id: dados.id || gerarId("orc"),
            number: existente ? existente.number : `ORC-${Date.now().toString().slice(-8)}`,
            customerId: limparTexto(dados.customerId),
            customerName: limparTexto(dados.customerName),
            customerPhone: limparTexto(dados.customerPhone).replace(/\D/g, ""),
            items: itens,
            subtotal: Number(subtotal.toFixed(2)),
            discount: Number(desconto.toFixed(2)),
            total: Number(Math.max(0, subtotal - desconto).toFixed(2)),
            validUntil: dados.validUntil || "",
            notes: limparTexto(dados.notes),
            status: existente ? existente.status : "pendente",
            createdAt: existente ? existente.createdAt : new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        await window.BancoDados.salvarRegistro("quotes", orcamento);
        return orcamento;
    }

    async function salvarCompra(dados) {
        if (!dados.items || dados.items.length === 0) {
            throw new Error("Adicione pelo menos um item à compra.");
        }
        const itens = dados.items.map((item) => ({
            productId: limparTexto(item.productId),
            description: limparTexto(item.description),
            quantity: numero(item.quantity),
            unitCost: numero(item.unitCost)
        })).filter((item) => item.description && item.quantity > 0 && item.unitCost >= 0);
        if (itens.length === 0) {
            throw new Error("Informe itens válidos na compra.");
        }
        const compra = {
            id: dados.id || gerarId("compra"),
            supplier: limparTexto(dados.supplier),
            paymentMethod: dados.paymentMethod || "other",
            items: itens,
            total: Number(itens.reduce((total, item) => total + item.quantity * item.unitCost, 0).toFixed(2)),
            createdAt: new Date().toISOString()
        };
        await window.BancoDados.salvarRegistro("purchases", compra);

        if (dados.addToStock) {
            for (const item of itens) {
                if (!item.productId) continue;
                const produto = await window.BancoDados.obterProduto(item.productId);
                if (!produto) continue;
            }
        }
        return compra;
    }

    async function registrarRecebimentoFiado(fiadoId, valor, metodo) {
        const fiado = (await listar("fiados")).find((registro) => registro.id === fiadoId);
        if (!fiado) throw new Error("Conta fiado não encontrada.");
        const restante = Math.max(0, numero(fiado.total) - numero(fiado.paid));
        const recebido = Math.min(restante, numero(valor));
        if (recebido <= 0) throw new Error("Informe um valor válido.");
        const pago = Number((numero(fiado.paid) + recebido).toFixed(2));
        fiado.paid = pago;
        fiado.status = pago >= numero(fiado.total) ? "pago" : "parcial";
        fiado.payments = [...(fiado.payments || []), {
            amount: recebido,
            method: metodo || "cash",
            createdAt: new Date().toISOString()
        }];
        fiado.updatedAt = new Date().toISOString();
        await window.BancoDados.salvarRegistro("fiados", fiado);
        await registrarMovimentoCaixa({
            type: "fiado",
            direction: "entrada",
            amount: recebido,
            method: metodo || "cash",
            note: `Recebimento fiado: ${fiado.customerName || "Cliente"}`
        });
        return fiado;
    }

    async function ajustarCashback(clienteId, valor, nota) {
        const clientes = await listar("customers");
        const cliente = clientes.find((registro) => registro.id === clienteId);
        if (!cliente) throw new Error("Cliente não encontrado.");
        const ajuste = numero(valor);
        if (ajuste === 0) throw new Error("Informe um valor diferente de zero.");
        cliente.cashback = Number(Math.max(0, numero(cliente.cashback) + ajuste).toFixed(2));
        cliente.updatedAt = new Date().toISOString();
        await window.BancoDados.salvarRegistro("customers", cliente);
        await window.BancoDados.salvarRegistro("cashbackLedger", {
            id: gerarId("cb"),
            customerId: cliente.id,
            customerName: cliente.name,
            type: ajuste >= 0 ? "ganho" : "resgate",
            amount: Math.abs(ajuste),
            note: limparTexto(nota) || "Ajuste manual",
            createdAt: new Date().toISOString()
        });
        return cliente;
    }

    async function criarFiado(dados) {
        const clienteId = limparTexto(dados.customerId);
        const cliente = (await listar("customers")).find((registro) => registro.id === clienteId);
        const total = numero(dados.total);
        if (!cliente) throw new Error("Selecione um cliente cadastrado.");
        if (total <= 0) throw new Error("Informe o valor da conta.");
        if (!dados.dueDate) throw new Error("Informe a data de vencimento.");
        const fiado = {
            id: gerarId("fiado"),
            customerId: cliente.id,
            customerName: cliente.name,
            customerPhone: cliente.phone || "",
            description: limparTexto(dados.description),
            total: Number(total.toFixed(2)),
            paid: 0,
            dueDate: dados.dueDate,
            status: "pendente",
            payments: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        await window.BancoDados.salvarRegistro("fiados", fiado);
        return fiado;
    }

    async function registrarMovimentoCaixa(dados) {
        const sessao = (await listar("cashSessions")).find((registro) => !registro.closedAt);
        const movimento = {
            id: gerarId("cx"),
            sessionId: sessao ? sessao.id : "",
            type: dados.type || "movimento",
            direction: dados.direction || "entrada",
            amount: numero(dados.amount),
            method: dados.method || "cash",
            note: limparTexto(dados.note),
            createdAt: new Date().toISOString()
        };
        if (movimento.amount <= 0) throw new Error("Informe um valor válido.");
        await window.BancoDados.salvarRegistro("cashMovements", movimento);
        return movimento;
    }

    async function abrirCaixa(valor) {
        const abertas = (await listar("cashSessions")).filter((registro) => !registro.closedAt);
        if (abertas.length) throw new Error("Já existe um caixa aberto.");
        const sessao = {
            id: gerarId("sessao"),
            openedAt: new Date().toISOString(),
            openingBalance: numero(valor),
            closedAt: "",
            closingBalance: null,
            difference: null
        };
        await window.BancoDados.salvarRegistro("cashSessions", sessao);
        await registrarMovimentoCaixa({
            type: "abertura",
            direction: "entrada",
            amount: Math.max(0, sessao.openingBalance),
            method: "cash",
            note: "Abertura de caixa"
        });
        return sessao;
    }

    async function fecharCaixa(valorContado, observacao) {
        const sessao = (await listar("cashSessions")).find((registro) => !registro.closedAt);
        if (!sessao) throw new Error("Não existe caixa aberto.");
        const movimentos = await listar("cashMovements");
        const daSessao = movimentos.filter((movimento) => movimento.sessionId === sessao.id);
        const esperado = daSessao.reduce((saldo, movimento) => {
            const valor = numero(movimento.amount);
            return saldo + (movimento.direction === "entrada" ? valor : -valor);
        }, 0);
        const contado = numero(valorContado);
        sessao.closedAt = new Date().toISOString();
        sessao.expectedBalance = Number(esperado.toFixed(2));
        sessao.closingBalance = contado;
        sessao.difference = Number((contado - esperado).toFixed(2));
        sessao.note = limparTexto(observacao);
        await window.BancoDados.salvarRegistro("cashSessions", sessao);
        return sessao;
    }

    return {
        listar,
        salvarCliente,
        salvarOrcamento,
        salvarCompra,
        registrarRecebimentoFiado,
        ajustarCashback,
        criarFiado,
        registrarMovimentoCaixa,
        abrirCaixa,
        fecharCaixa
    };
})();
