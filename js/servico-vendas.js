window.ServicoVendas = (() => {
    const formasPagamento = new Set(["cash", "pix", "debit", "credit", "transfer", "other"]);
    const canaisVenda = new Set(["physical", "whatsapp", "instagram", "barracao"]);
    const funcionarios = new Set(["Indiara", "Pamela", "NegoDom"]);

    function valorNumerico(value, label, allowZero) {
        if (value === null || value === undefined || String(value).trim() === "") {
            throw new Error(`Informe ${label}.`);
        }

        const number = Number(value);
        if (!Number.isFinite(number) || number < 0 || (!allowZero && number === 0)) {
            throw new Error(`${label} deve ser ${allowZero ? "igual ou maior que zero" : "maior que zero"}.`);
        }
        return number;
    }

    function paraCentavos(value, label) {
        const cents = Math.round(value * 100);
        if (!Number.isSafeInteger(cents)) {
            throw new Error(`${label} ultrapassa o limite permitido.`);
        }
        return cents;
    }

    async function obterCatalogo() {
        const products = await window.BancoDados.listarProdutos();
        return products
            .filter((product) => product.active !== false)
            .map((product) => ({
                ...product,
                variations: product.variations.filter((variation) => variation.active !== false)
            }))
            .filter((product) => product.variations.length > 0)
            .sort((first, second) => first.name.localeCompare(second.name, "pt-BR"));
    }

    async function criarVenda(input) {
        if (!funcionarios.has(input.employee)) {
            throw new Error("Selecione o vendedor responsável pela venda.");
        }
        if (!formasPagamento.has(input.paymentMethod)) {
            throw new Error("Selecione uma forma de pagamento válida.");
        }
        const channel = String(input.channel || "").trim();
        if (channel && !canaisVenda.has(channel)) {
            throw new Error("Selecione um canal de venda válido.");
        }
        if (!Array.isArray(input.items) || input.items.length === 0) {
            throw new Error("Adicione pelo menos um item à venda.");
        }

        const discountPercent = valorNumerico(input.discountPercent, "o percentual de desconto", true);
        if (discountPercent > 100) {
            throw new Error("O desconto não pode ser maior que 100%.");
        }

        const products = await window.BancoDados.listarProdutos();
        const productsById = new Map(products.map((product) => [product.id, product]));
        const variationsById = new Map();
        products.forEach((product) => {
            product.variations.forEach((variation) => {
                variationsById.set(variation.id, variation);
            });
        });
        const quantitiesByVariation = new Map();
        let subtotalCents = 0;
        const items = input.items.map((item) => {
            const product = productsById.get(item.productId);
            const variation = product && product.variations.find((candidate) => (
                candidate.id === item.variationId
            ));

            if (!product || product.active === false || !variation || variation.active === false) {
                throw new Error("Selecione um produto e uma variação ativos para cada item.");
            }

            const quantity = valorNumerico(item.quantity, "a quantidade", false);
            const unitPrice = valorNumerico(item.unitPrice, "o preço unitário", true);
            const lineTotalCents = paraCentavos(quantity * unitPrice, "O subtotal do item");
            subtotalCents += lineTotalCents;
            if (!Number.isSafeInteger(subtotalCents)) {
                throw new Error("O subtotal da venda ultrapassa o limite permitido.");
            }

            quantitiesByVariation.set(
                variation.id,
                (quantitiesByVariation.get(variation.id) || 0) + quantity
            );

            return {
                productId: product.id,
                variationId: variation.id,
                quantity,
                unitPrice,
                total: lineTotalCents / 100
            };
        });

        quantitiesByVariation.forEach((quantity, variationId) => {
            const variation = variationsById.get(variationId);
            if (quantity > Number(variation.stock)) {
                throw new Error(`Estoque insuficiente para "${variation.name}". Disponível: ${variation.stock}.`);
            }
        });

        const discountCents = Math.round(subtotalCents * discountPercent / 100);
        const sale = {
            id: window.BancoDados.gerarId(),
            date: new Date().toISOString(),
            customer: String(input.customer || "").trim(),
            employee: input.employee,
            paymentMethod: input.paymentMethod,
            channel,
            subtotal: subtotalCents / 100,
            discountPercent,
            discountAmount: discountCents / 100,
            total: (subtotalCents - discountCents) / 100,
            status: "completed"
        };

        return window.BancoDados.salvarVendaComEstoque(sale, items);
    }

    async function listarVendas() {
        const [sales, saleItems, products] = await Promise.all([
            window.BancoDados.listarTodos("sales"),
            window.BancoDados.listarTodos("saleItems"),
            window.BancoDados.listarProdutos()
        ]);
        const productsById = new Map(products.map((product) => [product.id, product]));
        const itemsBySale = new Map();

        saleItems.forEach((item) => {
            const items = itemsBySale.get(item.saleId) || [];
            const product = productsById.get(item.productId);
            const variation = product && product.variations.find((candidate) => (
                candidate.id === item.variationId
            ));
            items.push({
                ...item,
                productName: product ? product.name : "Produto não encontrado",
                variationName: variation ? variation.name : "Variação não encontrada",
                unit: variation ? variation.unit : ""
            });
            itemsBySale.set(item.saleId, items);
        });

        return sales
            .map((sale) => ({ ...sale, items: itemsBySale.get(sale.id) || [] }))
            .sort((first, second) => new Date(second.date).getTime() - new Date(first.date).getTime());
    }

    async function cancelarVenda(saleId, reason) {
        const idVenda = String(saleId || "").trim();
        const motivo = String(reason || "").trim();
        if (!idVenda) {
            throw new Error("Informe a venda que deseja cancelar.");
        }
        if (!motivo || motivo.length > 300) {
            throw new Error("Informe um motivo de cancelamento com até 300 caracteres.");
        }
        return window.BancoDados.cancelarVendaComEstorno(idVenda, motivo);
    }

    return {
        obterCatalogo,
        criarVenda,
        cancelarVenda,
        listarVendas
    };
})();

