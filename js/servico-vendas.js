window.ServicoVendas = (() => {
    const formasPagamento = new Set(["cash", "pix", "debit", "credit", "transfer", "other", "fiado"]);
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
        if (input.paymentMethod === "fiado" && !String(input.customerId || "").trim()) {
            throw new Error("Selecione um cliente cadastrado para vender no fiado.");
        }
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
            if (item.isMisc) {
                const quantity = valorNumerico(item.quantity, "a quantidade", false);
                const unitPrice = valorNumerico(item.unitPrice, "o preço unitário", true);
                const name = String(item.name || "").trim();
                if (!name) throw new Error("Informe a descrição do item avulso.");
                const lineTotalCents = paraCentavos(quantity * unitPrice, "O subtotal do item");
                subtotalCents += lineTotalCents;
                if (!Number.isSafeInteger(subtotalCents)) throw new Error("O subtotal da venda ultrapassa o limite permitido.");
                return {
                    isMisc: true,
                    name,
                    productId: "",
                    variationId: "",
                    quantity,
                    unitPrice,
                    total: lineTotalCents / 100
                };
            }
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
            customerId: String(input.customerId || "").trim(),
            employee: input.employee,
            paymentMethod: input.paymentMethod,
            channel,
            subtotal: subtotalCents / 100,
            discountPercent,
            discountAmount: discountCents / 100,
            total: (subtotalCents - discountCents) / 100,
            installments: Math.max(1, Number(input.installments) || 1),
            cashbackUsed: 0,
            cashbackEarned: 0,
            status: "completed"
        };
        const result = await window.BancoDados.salvarVendaComEstoque(sale, items);
        const customerId = String(input.customerId || "").trim();
        if (customerId) {
            const customers = await window.BancoDados.listarTodos("customers");
            const customer = customers.find((candidate) => candidate.id === customerId);
            if (customer) {
                const regrasLista = await window.BancoDados.listarTodos("cashbackSettings");
                const regra = regrasLista.find((candidate) => candidate.id === "regras-cashback") || null;
                let cashbackUsed = 0;
                if (Number(input.cashbackUsed) > 0 && regra) {
                    const maxByPercent = sale.total * Number(regra.maxDiscountPercent || 100) / 100;
                    cashbackUsed = Math.min(
                        Number(input.cashbackUsed),
                        Number(customer.cashback || 0),
                        maxByPercent
                    );
                    if (cashbackUsed > 0) {
                        sale.cashbackUsed = cashbackUsed;
                        customer.cashback = Number(Math.max(0, Number(customer.cashback || 0) - cashbackUsed).toFixed(2));
                        await window.BancoDados.salvarRegistro("cashbackLedger", {
                            id: window.BancoDados.gerarId(),
                            customerId: customer.id,
                            customerName: customer.name,
                            type: "resgate",
                            amount: cashbackUsed,
                            note: `Venda ${sale.id}`,
                            createdAt: sale.date
                        });
                    }
                }
                let cashbackEarned = 0;
                if (regra && regra.enabled && sale.total >= Number(regra.minPurchaseToEarn || 0)) {
                    if (input.paymentMethod !== "fiado" || regra.earnOnFiado) {
                        cashbackEarned = Number((sale.total * Number(regra.percent || 0) / 100).toFixed(2));
                        sale.cashbackEarned = cashbackEarned;
                        if (cashbackEarned > 0) {
                            customer.cashback = Number((Number(customer.cashback || 0) + cashbackEarned).toFixed(2));
                            await window.BancoDados.salvarRegistro("cashbackLedger", {
                                id: window.BancoDados.gerarId(),
                                customerId: customer.id,
                                customerName: customer.name,
                                type: "ganho",
                                amount: cashbackEarned,
                                note: `Venda ${sale.id}`,
                                createdAt: sale.date
                            });
                        }
                    }
                }
                sale.total = Number(Math.max(0, sale.total - cashbackUsed).toFixed(2));
                await window.BancoDados.salvarRegistro("customers", customer);
                await window.BancoDados.salvarRegistro("sales", sale);
            }
        }

        if (input.paymentMethod === "fiado") {
            if (!customerId) {
                throw new Error("Selecione um cliente cadastrado para vender no fiado.");
            }
            const customers = await window.BancoDados.listarTodos("customers");
            const customer = customers.find((candidate) => candidate.id === customerId);
            await window.BancoDados.salvarRegistro("fiados", {
                id: window.BancoDados.gerarId(),
                saleId: sale.id,
                saleNumber: sale.id,
                customerId,
                customerName: String(input.customer || "").trim(),
                customerPhone: customer ? customer.phone : "",
                description: `Venda ${sale.id}`,
                total: sale.total,
                paid: 0,
                dueDate: String(input.dueDate || ""),
                status: "pendente",
                payments: [],
                createdAt: sale.date,
                updatedAt: sale.date
            });
        } else {
            const sessions = await window.BancoDados.listarTodos("cashSessions");
            const session = sessions.find((candidate) => !candidate.closedAt);
            await window.BancoDados.salvarRegistro("cashMovements", {
                id: window.BancoDados.gerarId(),
                sessionId: session ? session.id : "",
                type: "venda",
                direction: "entrada",
                amount: sale.total,
                method: input.paymentMethod,
                note: `Venda ${sale.id}`,
                createdAt: sale.date
            });
        }

        return { ...result, sale };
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
                productName: item.isMisc ? item.name : (product ? product.name : "Produto não encontrado"),
                variationName: item.isMisc ? "Item avulso" : (variation ? variation.name : "Variação não encontrada"),
                unit: item.isMisc ? "un" : (variation ? variation.unit : "")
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

