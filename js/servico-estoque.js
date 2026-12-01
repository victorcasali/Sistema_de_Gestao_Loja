window.ServicoEstoque = (() => {
    const tiposMovimentacao = new Set(["entry", "exit", "loss", "adjustment"]);

    function textoObrigatorio(value, label) {
        const text = String(value || "").trim();
        if (!text) {
            throw new Error(`Informe ${label}.`);
        }
        return text;
    }

    function validarQuantidade(value, label, allowZero) {
        if (value === null || value === undefined || String(value).trim() === "") {
            throw new Error(`Informe ${label}.`);
        }

        const quantity = Number(value);
        if (!Number.isFinite(quantity) || quantity < 0 || (!allowZero && quantity === 0)) {
            throw new Error(`${label} deve ser ${allowZero ? "igual ou maior que zero" : "maior que zero"}.`);
        }
        return quantity;
    }

    async function obterVisaoGeral() {
        const [products, movements] = await Promise.all([
            window.BancoDados.listarProdutos(),
            window.BancoDados.listarTodos("stockMovements")
        ]);
        const productById = new Map(products.map((product) => [product.id, product]));
        const variationById = new Map();
        const inventoryItems = [];

        products.forEach((product) => {
            product.variations.forEach((variation) => {
                variationById.set(variation.id, variation);
                inventoryItems.push({
                    productId: product.id,
                    variationId: variation.id,
                    productName: product.name,
                    productCode: product.code,
                    productActive: product.active !== false,
                    variationName: variation.name,
                    variationActive: variation.active !== false,
                    unit: variation.unit,
                    stock: Number(variation.stock),
                    minimumStock: Number(variation.minimumStock)
                });
            });
        });

        const alerts = inventoryItems
            .filter((item) => item.productActive && item.variationActive && item.stock <= item.minimumStock)
            .map((item) => ({
                ...item,
                belowMinimum: item.stock < item.minimumStock
            }))
            .sort((first, second) => first.stock - second.stock);

        const history = movements
            .map((movement) => {
                const product = productById.get(movement.productId);
                const variation = variationById.get(movement.variationId);
                return {
                    ...movement,
                    productName: product ? product.name : "Produto não encontrado",
                    productCode: product ? product.code : "",
                    variationName: variation ? variation.name : "Variação não encontrada",
                    unit: variation ? variation.unit : ""
                };
            })
            .sort((first, second) => new Date(second.date).getTime() - new Date(first.date).getTime());

        return {
            products: products.filter((product) => (
                product.active !== false
                && product.variations.some((variation) => variation.active !== false)
            )),
            inventoryItems,
            alerts,
            history
        };
    }

    async function registrarMovimentacao(input) {
        const type = input.type;
        if (!tiposMovimentacao.has(type)) {
            throw new Error("Selecione um tipo de movimentação válido.");
        }

        const movement = {
            id: window.BancoDados.gerarId(),
            productId: textoObrigatorio(input.productId, "um produto"),
            variationId: textoObrigatorio(input.variationId, "uma variação"),
            type,
            reason: textoObrigatorio(input.reason, "o motivo da movimentação"),
            date: new Date().toISOString()
        };

        if (type === "adjustment") {
            movement.targetQuantity = validarQuantidade(input.quantity, "a nova quantidade", true);
        } else {
            movement.quantity = validarQuantidade(input.quantity, "a quantidade da movimentação", false);
        }

        return window.BancoDados.registrarMovimentacaoEstoque(movement);
    }

    function salvarVendaComEstoque(sale, items) {
        return window.BancoDados.salvarVendaComEstoque(sale, items);
    }

    return {
        obterVisaoGeral,
        registrarMovimentacao,
        salvarVendaComEstoque
    };
})();

