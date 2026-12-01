window.SalesService = (() => {
    const paymentMethods = new Set(["cash", "pix", "debit", "credit", "transfer", "other"]);
    const channels = new Set(["physical", "whatsapp", "instagram"]);

    function numberValue(value, label, allowZero) {
        if (value === null || value === undefined || String(value).trim() === "") {
            throw new Error(`Informe ${label}.`);
        }

        const number = Number(value);
        if (!Number.isFinite(number) || number < 0 || (!allowZero && number === 0)) {
            throw new Error(`${label} deve ser ${allowZero ? "igual ou maior que zero" : "maior que zero"}.`);
        }
        return number;
    }

    function toCents(value, label) {
        const cents = Math.round(value * 100);
        if (!Number.isSafeInteger(cents)) {
            throw new Error(`${label} ultrapassa o limite permitido.`);
        }
        return cents;
    }

    async function getCatalog() {
        const products = await window.StoreDB.getProducts();
        return products
            .filter((product) => product.active !== false)
            .map((product) => ({
                ...product,
                variations: product.variations.filter((variation) => variation.active !== false)
            }))
            .filter((product) => product.variations.length > 0)
            .sort((first, second) => first.name.localeCompare(second.name, "pt-BR"));
    }

    async function createSale(input) {
        if (!paymentMethods.has(input.paymentMethod)) {
            throw new Error("Selecione uma forma de pagamento válida.");
        }
        if (!channels.has(input.channel)) {
            throw new Error("Selecione um canal de venda válido.");
        }
        if (!Array.isArray(input.items) || input.items.length === 0) {
            throw new Error("Adicione pelo menos um item à venda.");
        }

        const discountPercent = numberValue(input.discountPercent, "o percentual de desconto", true);
        if (discountPercent > 100) {
            throw new Error("O desconto não pode ser maior que 100%.");
        }

        const products = await window.StoreDB.getProducts();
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

            const quantity = numberValue(item.quantity, "a quantidade", false);
            const unitPrice = numberValue(item.unitPrice, "o preço unitário", true);
            const lineTotalCents = toCents(quantity * unitPrice, "O subtotal do item");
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
            id: window.StoreDB.createId(),
            date: new Date().toISOString(),
            customer: String(input.customer || "").trim(),
            paymentMethod: input.paymentMethod,
            channel: input.channel,
            subtotal: subtotalCents / 100,
            discountPercent,
            discountAmount: discountCents / 100,
            total: (subtotalCents - discountCents) / 100,
            status: "completed"
        };

        return window.StoreDB.saveSaleWithStock(sale, items);
    }

    async function listSales() {
        const [sales, saleItems, products] = await Promise.all([
            window.StoreDB.getAll("sales"),
            window.StoreDB.getAll("saleItems"),
            window.StoreDB.getProducts()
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

    return {
        getCatalog,
        createSale,
        listSales
    };
})();
