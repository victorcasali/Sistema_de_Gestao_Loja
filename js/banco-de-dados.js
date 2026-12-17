window.BancoDados = (() => {
    const NOME_BANCO_DADOS = "raiz-loja";
    const VERSAO_BANCO_DADOS = 3;
    const NOMES_ARMAZENAMENTOS = [
        "products",
        "variations",
        "stockMovements",
        "sales",
        "saleItems",
        "expenses",
        "customers",
        "quotes",
        "fiados",
        "cashbackLedger",
        "purchases",
        "cashSessions",
        "cashMovements",
        "cashbackSettings",
        "suppliers"
    ];

    let bancoDados;
    let abrindoBancoDados;

    function gerarId() {
        if (window.crypto && typeof window.crypto.randomUUID === "function") {
            return window.crypto.randomUUID();
        }

        if (!window.crypto || typeof window.crypto.getRandomValues !== "function") {
            throw new Error("Este navegador não consegue gerar identificadores seguros.");
        }

        const bytes = new Uint8Array(16);
        window.crypto.getRandomValues(bytes);
        bytes[6] = (bytes[6] & 15) | 64;
        bytes[8] = (bytes[8] & 63) | 128;
        const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
        return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }

    function abrirBanco() {
        if (bancoDados) {
            return Promise.resolve(bancoDados);
        }

        if (abrindoBancoDados) {
            return abrindoBancoDados;
        }

        if (!window.indexedDB) {
            return Promise.reject(new Error("Este navegador não oferece suporte ao IndexedDB."));
        }

        abrindoBancoDados = new Promise((resolve, reject) => {
            const request = window.indexedDB.open(NOME_BANCO_DADOS, VERSAO_BANCO_DADOS);

            request.onupgradeneeded = () => {
                const db = request.result;
                const transaction = request.transaction;

                const stores = [
                    {
                        name: "products",
                        options: { keyPath: "id" },
                        indexes: [
                            ["name", "name", { unique: false }],
                            ["codeKey", "codeKey", { unique: true }],
                            ["active", "active", { unique: false }]
                        ]
                    },
                    {
                        name: "variations",
                        options: { keyPath: "id" },
                        indexes: [
                            ["productId", "productId", { unique: false }],
                            ["active", "active", { unique: false }]
                        ]
                    },
                    {
                        name: "stockMovements",
                        options: { keyPath: "id" },
                        indexes: [
                            ["productId", "productId", { unique: false }],
                            ["variationId", "variationId", { unique: false }],
                            ["date", "date", { unique: false }],
                            ["type", "type", { unique: false }]
                        ]
                    },
                    {
                        name: "sales",
                        options: { keyPath: "id" },
                        indexes: [
                            ["date", "date", { unique: false }],
                            ["status", "status", { unique: false }]
                        ]
                    },
                    {
                        name: "saleItems",
                        options: { keyPath: "id" },
                        indexes: [
                            ["saleId", "saleId", { unique: false }],
                            ["productId", "productId", { unique: false }],
                            ["variationId", "variationId", { unique: false }]
                        ]
                    },
                    {
                        name: "expenses",
                        options: { keyPath: "id" },
                        indexes: [
                            ["date", "date", { unique: false }],
                            ["category", "category", { unique: false }]
                        ]
                    },
                    {
                        name: "customers",
                        options: { keyPath: "id" },
                        indexes: [
                            ["name", "name", { unique: false }],
                            ["phone", "phone", { unique: false }]
                        ]
                    },
                    {
                        name: "quotes",
                        options: { keyPath: "id" },
                        indexes: [
                            ["customerId", "customerId", { unique: false }],
                            ["status", "status", { unique: false }],
                            ["createdAt", "createdAt", { unique: false }]
                        ]
                    },
                    {
                        name: "fiados",
                        options: { keyPath: "id" },
                        indexes: [
                            ["customerId", "customerId", { unique: false }],
                            ["status", "status", { unique: false }],
                            ["dueDate", "dueDate", { unique: false }]
                        ]
                    },
                    {
                        name: "cashbackLedger",
                        options: { keyPath: "id" },
                        indexes: [
                            ["customerId", "customerId", { unique: false }],
                            ["createdAt", "createdAt", { unique: false }]
                        ]
                    },
                    {
                        name: "purchases",
                        options: { keyPath: "id" },
                        indexes: [
                            ["supplier", "supplier", { unique: false }],
                            ["createdAt", "createdAt", { unique: false }]
                        ]
                    },
                    {
                        name: "cashSessions",
                        options: { keyPath: "id" },
                        indexes: [
                            ["openedAt", "openedAt", { unique: false }],
                            ["closedAt", "closedAt", { unique: false }]
                        ]
                    },
                    {
                        name: "cashMovements",
                        options: { keyPath: "id" },
                        indexes: [
                            ["sessionId", "sessionId", { unique: false }],
                            ["createdAt", "createdAt", { unique: false }],
                            ["direction", "direction", { unique: false }]
                        ]
                    },
                    {
                        name: "cashbackSettings",
                        options: { keyPath: "id" },
                        indexes: []
                    },
                    {
                        name: "suppliers",
                        options: { keyPath: "id" },
                        indexes: [
                            ["name", "name", { unique: false }],
                            ["phone", "phone", { unique: false }]
                        ]
                    }
                ];

                stores.forEach((definition) => {
                    const store = db.objectStoreNames.contains(definition.name)
                        ? transaction.objectStore(definition.name)
                        : db.createObjectStore(definition.name, definition.options);

                    definition.indexes.forEach(([name, path, options]) => {
                        if (!store.indexNames.contains(name)) {
                            store.createIndex(name, path, options);
                        }
                    });
                });
            };

            request.onsuccess = () => {
                bancoDados = request.result;
                bancoDados.onversionchange = () => {
                    bancoDados.close();
                    bancoDados = undefined;
                };
                resolve(bancoDados);
            };

            request.onerror = () => {
                reject(request.error || new Error("Não foi possível abrir o banco de dados."));
            };

            request.onblocked = () => {
                reject(new Error("Feche as outras abas do sistema para atualizar o banco de dados."));
            };
        }).then(
            (db) => {
                abrindoBancoDados = undefined;
                return db;
            },
            (error) => {
                abrindoBancoDados = undefined;
                throw error;
            }
        );

        return abrindoBancoDados;
    }

    function executarTransacao(nomesArmazenamentos, mode, configure) {
        return abrirBanco().then((db) => new Promise((resolve, reject) => {
            const transaction = db.transaction(nomesArmazenamentos, mode);
            let result;
            let operationError;

            transaction.oncomplete = () => resolve(result);
            transaction.onerror = () => {
                reject(operationError || transaction.error || new Error("A operação no banco de dados falhou."));
            };
            transaction.onabort = () => {
                reject(operationError || transaction.error || new Error("A operação no banco de dados foi cancelada."));
            };

            try {
                configure(
                    transaction,
                    (value) => {
                        result = value;
                    },
                    (error) => {
                        operationError = error;
                        transaction.abort();
                    },
                    (error) => {
                        operationError = error;
                    }
                );
            } catch (error) {
                operationError = error;
                transaction.abort();
            }
        }));
    }

    function listarTodos(storeName) {
        return executarTransacao([storeName], "readonly", (transaction, setResult) => {
            const request = transaction.objectStore(storeName).getAll();
            request.onsuccess = () => setResult(request.result);
        });
    }

    function exportarDadosBackup() {
        return executarTransacao(NOMES_ARMAZENAMENTOS, "readonly", (transaction, setResult, abort, captureError) => {
            const dados = {};
            let pendentes = NOMES_ARMAZENAMENTOS.length;
            NOMES_ARMAZENAMENTOS.forEach((nomeArmazenamento) => {
                const request = transaction.objectStore(nomeArmazenamento).getAll();
                request.onsuccess = () => {
                    dados[nomeArmazenamento] = request.result;
                    pendentes -= 1;
                    if (pendentes === 0) {
                        setResult(dados);
                    }
                };
                request.onerror = () => captureError(
                    request.error || new Error(`Não foi possível ler ${nomeArmazenamento} para o backup.`)
                );
            });
        });
    }

    function restaurarDadosBackup(dados) {
        if (!dados || NOMES_ARMAZENAMENTOS.some((nome) => !Array.isArray(dados[nome]))) {
            throw new Error("O conteúdo do backup não possui todas as listas de dados esperadas.");
        }

        return executarTransacao(NOMES_ARMAZENAMENTOS, "readwrite", (transaction, setResult, abort, captureError) => {
            const totais = {};
            NOMES_ARMAZENAMENTOS.forEach((nomeArmazenamento) => {
                const armazenamento = transaction.objectStore(nomeArmazenamento);
                const limpeza = armazenamento.clear();
                limpeza.onerror = () => captureError(
                    limpeza.error || new Error(`Não foi possível preparar ${nomeArmazenamento} para restauração.`)
                );
                dados[nomeArmazenamento].forEach((registro) => {
                    const gravacao = armazenamento.put(registro);
                    gravacao.onerror = () => captureError(
                        gravacao.error || new Error(`Não foi possível restaurar um registro de ${nomeArmazenamento}.`)
                    );
                });
                totais[nomeArmazenamento] = dados[nomeArmazenamento].length;
            });
            setResult(totais);
        });
    }

    function limparHistoricoMantendoEstoque() {
        const date = new Date().toISOString();
        return executarTransacao(
            ["variations", "stockMovements", "sales", "saleItems", "expenses"],
            "readwrite",
            (transaction, setResult, abort, captureError) => {
                const variationsRequest = transaction.objectStore("variations").getAll();
                variationsRequest.onerror = () => captureError(
                    variationsRequest.error || new Error("Não foi possível ler os saldos atuais.")
                );
                variationsRequest.onsuccess = () => {
                    const openingMovements = [];
                    for (const variation of variationsRequest.result) {
                        const stock = Number(variation.stock);
                        if (!Number.isFinite(stock) || stock < 0) {
                            abort(new Error("Um saldo inválido impede a limpeza segura do histórico."));
                            return;
                        }
                        openingMovements.push({
                            id: gerarId(),
                            productId: variation.productId,
                            variationId: variation.id,
                            type: "adjustment",
                            quantity: stock,
                            previousQuantity: 0,
                            newQuantity: stock,
                            reason: "Saldo de abertura após limpeza do histórico",
                            date
                        });
                    }

                    ["stockMovements", "sales", "saleItems", "expenses"].forEach((storeName) => {
                        const request = transaction.objectStore(storeName).clear();
                        request.onerror = () => captureError(
                            request.error || new Error(`Não foi possível limpar ${storeName}.`)
                        );
                    });
                    const movementStore = transaction.objectStore("stockMovements");
                    openingMovements.forEach((movement) => {
                        const request = movementStore.add(movement);
                        request.onerror = () => captureError(
                            request.error || new Error("Não foi possível registrar os saldos de abertura.")
                        );
                    });
                    setResult({
                        vendas: 0,
                        itensVendidos: 0,
                        despesas: 0,
                        saldosDeAbertura: openingMovements.length
                    });
                };
            }
        );
    }

    function zerarSistema() {
        const dadosVazios = {};
        NOMES_ARMAZENAMENTOS.forEach((nomeArmazenamento) => {
            dadosVazios[nomeArmazenamento] = [];
        });
        return restaurarDadosBackup(dadosVazios);
    }

    function listarProdutos() {
        return executarTransacao(["products", "variations"], "readonly", (transaction, setResult) => {
            const productsRequest = transaction.objectStore("products").getAll();
            const variationsRequest = transaction.objectStore("variations").getAll();
            let products;
            let variations;

            function definirProdutosQuandoProntos() {
                if (!products || !variations) {
                    return;
                }

                const variationsByProduct = new Map();
                variations.forEach((variation) => {
                    const productVariations = variationsByProduct.get(variation.productId) || [];
                    productVariations.push(variation);
                    variationsByProduct.set(variation.productId, productVariations);
                });

                setResult(products.map((product) => ({
                    ...product,
                    variations: variationsByProduct.get(product.id) || []
                })));
            }

            productsRequest.onsuccess = () => {
                products = productsRequest.result;
                definirProdutosQuandoProntos();
            };

            variationsRequest.onsuccess = () => {
                variations = variationsRequest.result;
                definirProdutosQuandoProntos();
            };
        });
    }

    function obterProduto(productId) {
        return listarProdutos().then((products) => (
            products.find((product) => product.id === productId) || null
        ));
    }

    function salvarProduto(product) {
        const nomesArmazenamentos = ["products", "variations", "saleItems", "stockMovements"];

        return executarTransacao(nomesArmazenamentos, "readwrite", (transaction, setResult, abort, captureError) => {
            const productStore = transaction.objectStore("products");
            const variationStore = transaction.objectStore("variations");
            const stockMovementStore = transaction.objectStore("stockMovements");
            const existingRequest = variationStore.index("productId").getAll(product.id);

            existingRequest.onsuccess = () => {
                const existingVariations = existingRequest.result;
                const existingVariationIds = new Set(existingVariations.map((variation) => variation.id));
                const submittedIds = new Set(product.variations.map((variation) => variation.id));
                const removedVariations = existingVariations.filter((variation) => !submittedIds.has(variation.id));
                const acompanharErroGravacao = (request) => {
                    request.onerror = () => {
                        captureError(request.error || new Error("Não foi possível gravar os dados."));
                    };
                };

                const salvarAlteracoes = () => {
                    acompanharErroGravacao(productStore.put({
                        id: product.id,
                        name: product.name,
                        category: product.category,
                        code: product.code,
                        codeKey: product.codeKey,
                        image: product.image || null,
                        description: product.description || "",
                        active: product.active !== false,
                        createdAt: product.createdAt,
                        updatedAt: product.updatedAt
                    }));

                    removedVariations.forEach((variation) => variationStore.delete(variation.id));

                    product.variations.forEach((variation) => {
                        acompanharErroGravacao(variationStore.put({
                            id: variation.id,
                            productId: product.id,
                            name: variation.name,
                            cost: variation.cost,
                            salePrice: variation.salePrice,
                            stock: variation.stock,
                            minimumStock: variation.minimumStock,
                            unit: variation.unit,
                            active: variation.active !== false,
                            createdAt: variation.createdAt,
                            updatedAt: variation.updatedAt
                        }));

                        if (!existingVariationIds.has(variation.id) && variation.stock > 0) {
                            acompanharErroGravacao(stockMovementStore.add({
                                id: gerarId(),
                                productId: product.id,
                                variationId: variation.id,
                                type: "entry",
                                quantity: variation.stock,
                                previousQuantity: 0,
                                newQuantity: variation.stock,
                                reason: "Saldo inicial informado no cadastro do produto",
                                date: variation.createdAt
                            }));
                        }
                    });

                    setResult(product);
                };

                if (removedVariations.length === 0) {
                    salvarAlteracoes();
                    return;
                }

                let pendingChecks = removedVariations.length * 2;
                let variantIsInUse = false;

                removedVariations.forEach((variation) => {
                    ["saleItems", "stockMovements"].forEach((storeName) => {
                        const request = transaction
                            .objectStore(storeName)
                            .index("variationId")
                            .getKey(variation.id);

                        request.onsuccess = () => {
                            if (request.result !== undefined) {
                                variantIsInUse = true;
                            }

                            pendingChecks -= 1;

                            if (pendingChecks === 0) {
                                if (variantIsInUse) {
                                    abort(new Error("Não é possível remover uma variação que já possui movimentações ou vendas."));
                                } else {
                                    salvarAlteracoes();
                                }
                            }
                        };
                    });
                });
            };
        });
    }

    function importarProdutos(products) {
        if (!Array.isArray(products) || products.length === 0) {
            throw new Error("O arquivo não contém produtos para importar.");
        }

        return executarTransacao(
            ["products", "variations", "stockMovements"],
            "readwrite",
            (transaction, setResult) => {
                const productStore = transaction.objectStore("products");
                const variationStore = transaction.objectStore("variations");
                const movementStore = transaction.objectStore("stockMovements");

                products.forEach((product) => {
                    productStore.add({
                        id: product.id,
                        name: product.name,
                        category: product.category,
                        code: product.code,
                        codeKey: product.codeKey,
                        image: null,
                        description: product.description || "",
                        active: true,
                        createdAt: product.createdAt,
                        updatedAt: product.updatedAt
                    });

                    product.variations.forEach((variation) => {
                        variationStore.add(variation);

                        if (variation.stock > 0) {
                            movementStore.add({
                                id: gerarId(),
                                productId: product.id,
                                variationId: variation.id,
                                type: "entry",
                                quantity: variation.stock,
                                previousQuantity: 0,
                                newQuantity: variation.stock,
                                reason: "Saldo inicial informado na importação de produtos",
                                date: variation.createdAt
                            });
                        }
                    });
                });

                setResult(products);
            }
        );
    }

    function registrarMovimentacaoEstoque(input) {
        const supportedTypes = new Set(["entry", "exit", "loss", "adjustment", "sale"]);
        const type = input && input.type;
        const reason = String(input && input.reason || "").trim();

        if (!input || !input.productId || !input.variationId) {
            throw new Error("Selecione um produto e uma variação válidos.");
        }
        if (!supportedTypes.has(type)) {
            throw new Error("Tipo de movimentação inválido.");
        }
        if (!reason) {
            throw new Error("Informe o motivo da movimentação.");
        }

        const movement = {
            id: input.id || gerarId(),
            productId: input.productId,
            variationId: input.variationId,
            type,
            quantity: Number(input.quantity),
            targetQuantity: input.targetQuantity === undefined ? undefined : Number(input.targetQuantity),
            reason,
            date: input.date || new Date().toISOString(),
            saleId: input.saleId || undefined
        };

        return executarTransacao(["variations", "stockMovements"], "readwrite", (transaction, setResult, abort, captureError) => {
            const variationStore = transaction.objectStore("variations");
            const movementStore = transaction.objectStore("stockMovements");
            const request = variationStore.get(movement.variationId);

            request.onsuccess = () => {
                const variation = request.result;
                if (!variation || variation.productId !== movement.productId) {
                    abort(new Error("A variação selecionada não pertence ao produto escolhido."));
                    return;
                }

                const previousQuantity = Number(variation.stock);
                let newQuantity;
                let movementQuantity;

                if (movement.type === "adjustment") {
                    if (!Number.isFinite(movement.targetQuantity) || movement.targetQuantity < 0) {
                        abort(new Error("A nova quantidade deve ser um número igual ou maior que zero."));
                        return;
                    }
                    newQuantity = movement.targetQuantity;
                    movementQuantity = Math.abs(newQuantity - previousQuantity);
                    if (movementQuantity === 0) {
                        abort(new Error("A quantidade informada já corresponde ao estoque atual."));
                        return;
                    }
                } else {
                    if (!Number.isFinite(movement.quantity) || movement.quantity <= 0) {
                        abort(new Error("A quantidade da movimentação deve ser maior que zero."));
                        return;
                    }
                    const isEntry = movement.type === "entry";
                    newQuantity = previousQuantity + (isEntry ? movement.quantity : -movement.quantity);
                    movementQuantity = movement.quantity;
                }

                if (newQuantity < 0) {
                    abort(new Error(`Estoque insuficiente. Quantidade disponível: ${previousQuantity}.`));
                    return;
                }

                const savedMovement = {
                    id: movement.id,
                    productId: movement.productId,
                    variationId: movement.variationId,
                    type: movement.type,
                    quantity: movementQuantity,
                    previousQuantity,
                    newQuantity,
                    reason: movement.reason,
                    date: movement.date
                };
                if (movement.type === "adjustment") {
                    savedMovement.adjustedTo = newQuantity;
                }
                if (movement.saleId) {
                    savedMovement.saleId = movement.saleId;
                }

                const variationRequest = variationStore.put({
                    ...variation,
                    stock: newQuantity,
                    updatedAt: movement.date
                });
                const movementRequest = movementStore.add(savedMovement);
                variationRequest.onerror = () => captureError(variationRequest.error);
                movementRequest.onerror = () => captureError(movementRequest.error);
                setResult(savedMovement);
            };
        });
    }

    function salvarVendaComEstoque(sale, items) {
        if (!sale || !sale.id) {
            throw new Error("A venda precisa ter um identificador.");
        }
        if (!Array.isArray(items) || items.length === 0) {
            throw new Error("A venda precisa ter pelo menos um item.");
        }

        const date = sale.date || new Date().toISOString();
        let subtotalCents = 0;
        const saleItems = items.map((item) => {
            const quantity = Number(item.quantity);
            const unitPrice = Number(item.unitPrice);
            const total = Number(item.total);
            if (item.isMisc) {
                if (!String(item.name || "").trim()) {
                    throw new Error("Cada item avulso precisa ter uma descrição.");
                }
                if (!Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(unitPrice) || unitPrice < 0) {
                    throw new Error("Cada item avulso precisa ter quantidade e preço válidos.");
                }
                const lineTotalCents = Math.round(quantity * unitPrice * 100);
                if (!Number.isSafeInteger(lineTotalCents) || Math.round(total * 100) !== lineTotalCents) {
                    throw new Error("O subtotal do item avulso não corresponde à quantidade e ao preço.");
                }
                subtotalCents += lineTotalCents;
                return {
                    id: item.id || gerarId(),
                    saleId: sale.id,
                    isMisc: true,
                    name: String(item.name).trim(),
                    productId: "",
                    variationId: "",
                    quantity,
                    unitPrice,
                    total: lineTotalCents / 100
                };
            }
            if (
                !item.productId
                || !item.variationId
                || !Number.isFinite(quantity)
                || quantity <= 0
                || !Number.isFinite(unitPrice)
                || unitPrice < 0
                || !Number.isFinite(total)
                || total < 0
            ) {
                throw new Error("Cada item da venda precisa ter produto, variação e quantidade válidos.");
            }

            const lineTotalCents = Math.round(quantity * unitPrice * 100);
            if (!Number.isSafeInteger(lineTotalCents) || Math.round(total * 100) !== lineTotalCents) {
                throw new Error("O subtotal dos itens da venda não corresponde às quantidades e aos preços.");
            }
            subtotalCents += lineTotalCents;

            return {
                id: item.id || gerarId(),
                saleId: sale.id,
                productId: item.productId,
                variationId: item.variationId,
                quantity,
                unitPrice,
                total: lineTotalCents / 100
            };
        });
        if (!Number.isSafeInteger(subtotalCents)) {
            throw new Error("O subtotal da venda ultrapassa o limite permitido.");
        }

        const discountPercent = sale.discountPercent === undefined ? 0 : Number(sale.discountPercent);
        if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
            throw new Error("O desconto deve ser um percentual entre 0 e 100.");
        }

        const discountCents = Math.round(subtotalCents * discountPercent / 100);
        const totalCents = subtotalCents - discountCents;
        const calculatedTotals = {
            subtotal: subtotalCents / 100,
            discountPercent,
            discountAmount: discountCents / 100,
            total: totalCents / 100
        };
        ["subtotal", "discountAmount", "total"].forEach((field) => {
            if (sale[field] !== undefined && Math.round(Number(sale[field]) * 100) !== Math.round(calculatedTotals[field] * 100)) {
                throw new Error("Os valores da venda não correspondem aos itens e ao desconto.");
            }
        });

        const productByVariation = new Map();
        saleItems.forEach((item) => {
            if (item.isMisc) return;
            const productId = productByVariation.get(item.variationId);
            if (productId && productId !== item.productId) {
                throw new Error("A variação da venda não pertence ao produto selecionado.");
            }
            productByVariation.set(item.variationId, item.productId);
        });

        return executarTransacao(
            ["sales", "saleItems", "variations", "stockMovements"],
            "readwrite",
            (transaction, setResult, abort, captureError) => {
                const saleStore = transaction.objectStore("sales");
                const saleItemStore = transaction.objectStore("saleItems");
                const variationStore = transaction.objectStore("variations");
                const movementStore = transaction.objectStore("stockMovements");
                const groupedItems = new Map();

                saleItems.forEach((item) => {
                    if (item.isMisc) {
                        saleItemStore.add(item).onerror = (event) => captureError(event.target.error);
                        return;
                    }
                    const group = groupedItems.get(item.variationId) || {
                        productId: item.productId,
                        quantity: 0,
                        items: []
                    };
                    group.quantity += item.quantity;
                    group.items.push(item);
                    groupedItems.set(item.variationId, group);
                });

                const variations = new Map();
                let pending = groupedItems.size;
                let failed = false;

                if (pending === 0) {
                    const savedSale = { ...sale, ...calculatedTotals, date };
                    saleStore.add(savedSale).onerror = (event) => captureError(event.target.error);
                    setResult({ sale: savedSale, items: saleItems });
                }

                groupedItems.forEach((group, variationId) => {
                    const request = variationStore.get(variationId);
                    request.onsuccess = () => {
                        if (failed) {
                            return;
                        }
                        const variation = request.result;
                        if (!variation || variation.productId !== group.productId) {
                            failed = true;
                            abort(new Error("Uma variação da venda não pertence ao produto selecionado."));
                            return;
                        }

                        if (!Number.isFinite(Number(variation.cost)) || Number(variation.cost) < 0) {
                            failed = true;
                            abort(new Error("Não foi possível registrar o custo da variação vendida."));
                            return;
                        }

                        if (Number(variation.stock) < group.quantity) {
                            failed = true;
                            abort(new Error(`Estoque insuficiente para concluir a venda. Disponível: ${variation.stock}.`));
                            return;
                        }

                        variations.set(variationId, variation);
                        pending -= 1;
                        if (pending === 0) {
                            const savedSale = { ...sale, ...calculatedTotals, date };
                            saleStore.add(savedSale).onerror = (event) => {
                                captureError(event.target.error);
                            };

                            const remainingByVariation = new Map();
                            groupedItems.forEach((itemGroup, id) => {
                                remainingByVariation.set(id, Number(variations.get(id).stock));
                            });

                            saleItems.forEach((item) => {
                                if (item.isMisc) {
                                    saleItemStore.add(item).onerror = (event) => {
                                        captureError(event.target.error);
                                    };
                                    return;
                                }
                                const savedItem = {
                                    ...item,
                                    unitCost: Number(variations.get(item.variationId).cost)
                                };
                                saleItemStore.add(savedItem).onerror = (event) => {
                                    captureError(event.target.error);
                                };
                                const previousQuantity = remainingByVariation.get(item.variationId);
                                const newQuantity = previousQuantity - item.quantity;
                                remainingByVariation.set(item.variationId, newQuantity);
                                movementStore.add({
                                    id: gerarId(),
                                    saleId: sale.id,
                                    productId: item.productId,
                                    variationId: item.variationId,
                                    type: "sale",
                                    quantity: item.quantity,
                                    previousQuantity,
                                    newQuantity,
                                    reason: `Venda ${sale.id}`,
                                    date
                                }).onerror = (event) => {
                                    captureError(event.target.error);
                                };
                            });

                            remainingByVariation.forEach((quantity, variationId) => {
                                const variation = variations.get(variationId);
                                const request = variationStore.put({
                                    ...variation,
                                    stock: quantity,
                                    updatedAt: date
                                });
                                request.onerror = () => captureError(request.error);
                            });
                            setResult({ sale: savedSale, items: saleItems.map((item) => ({
                                ...item,
                                unitCost: Number(variations.get(item.variationId).cost)
                            })) });
                        }
                    };
                });
            }
        );
    }

    function cancelarVendaComEstorno(saleId, reason) {
        const cancellationReason = String(reason || "").trim();
        if (!saleId) {
            throw new Error("Informe a venda que deseja cancelar.");
        }
        if (!cancellationReason || cancellationReason.length > 300) {
            throw new Error("Informe um motivo de cancelamento com até 300 caracteres.");
        }

        const date = new Date().toISOString();
        return executarTransacao(
            ["sales", "saleItems", "variations", "stockMovements"],
            "readwrite",
            (transaction, setResult, abort, captureError) => {
                const saleStore = transaction.objectStore("sales");
                const itemStore = transaction.objectStore("saleItems");
                const variationStore = transaction.objectStore("variations");
                const movementStore = transaction.objectStore("stockMovements");
                const saleRequest = saleStore.get(saleId);

                saleRequest.onerror = () => captureError(saleRequest.error);
                saleRequest.onsuccess = () => {
                    const sale = saleRequest.result;
                    if (!sale) {
                        abort(new Error("A venda selecionada não foi encontrada."));
                        return;
                    }
                    if (sale.status !== "completed") {
                        abort(new Error("Somente vendas concluídas podem ser canceladas."));
                        return;
                    }

                    const itemsRequest = itemStore.index("saleId").getAll(saleId);
                    itemsRequest.onerror = () => captureError(itemsRequest.error);
                    itemsRequest.onsuccess = () => {
                        const groupedItems = new Map();
                        let invalidItems = false;
                        for (const item of itemsRequest.result) {
                            const quantity = Number(item.quantity);
                            if (
                                !item.productId
                                || !item.variationId
                                || !Number.isFinite(quantity)
                                || quantity <= 0
                            ) {
                                invalidItems = true;
                                abort(new Error("A venda contém itens inválidos; o estoque não foi alterado."));
                                break;
                            }
                            const group = groupedItems.get(item.variationId) || {
                                productId: item.productId,
                                quantity: 0
                            };
                            if (group.productId !== item.productId) {
                                invalidItems = true;
                                abort(new Error("Os itens da venda têm vínculos de produto inválidos."));
                                break;
                            }
                            const quantityTotal = group.quantity + quantity;
                            if (!Number.isFinite(quantityTotal)) {
                                invalidItems = true;
                                abort(new Error("A quantidade total da venda ultrapassa o limite permitido."));
                                break;
                            }
                            group.quantity = quantityTotal;
                            groupedItems.set(item.variationId, group);
                        }

                        if (invalidItems) {
                            return;
                        }
                        if (groupedItems.size === 0) {
                            abort(new Error("A venda não possui itens para devolver ao estoque."));
                            return;
                        }

                        const updatedVariations = new Map();
                        let pending = groupedItems.size;
                        let failed = false;
                        groupedItems.forEach((group, variationId) => {
                            const variationRequest = variationStore.get(variationId);
                            variationRequest.onerror = () => captureError(variationRequest.error);
                            variationRequest.onsuccess = () => {
                                if (failed) {
                                    return;
                                }
                                const variation = variationRequest.result;
                                if (!variation || variation.productId !== group.productId) {
                                    failed = true;
                                    abort(new Error("Uma variação da venda não existe ou não pertence ao produto."));
                                    return;
                                }

                                const previousQuantity = Number(variation.stock);
                                const newQuantity = previousQuantity + group.quantity;
                                if (
                                    !Number.isFinite(previousQuantity)
                                    || previousQuantity < 0
                                    || !Number.isFinite(newQuantity)
                                ) {
                                    failed = true;
                                    abort(new Error("Não foi possível calcular o saldo devolvido ao estoque."));
                                    return;
                                }

                                updatedVariations.set(variationId, {
                                    variation,
                                    group,
                                    previousQuantity,
                                    newQuantity
                                });
                                pending -= 1;
                                if (pending !== 0) {
                                    return;
                                }

                                const cancelledSale = {
                                    ...sale,
                                    status: "cancelled",
                                    cancelledAt: date,
                                    cancellationReason
                                };
                                saleStore.put(cancelledSale).onerror = (event) => {
                                    captureError(event.target.error);
                                };
                                updatedVariations.forEach((updated, id) => {
                                    variationStore.put({
                                        ...updated.variation,
                                        stock: updated.newQuantity,
                                        updatedAt: date
                                    }).onerror = (event) => captureError(event.target.error);
                                    movementStore.add({
                                        id: gerarId(),
                                        saleId,
                                        productId: updated.group.productId,
                                        variationId: id,
                                        type: "saleReturn",
                                        quantity: updated.group.quantity,
                                        previousQuantity: updated.previousQuantity,
                                        newQuantity: updated.newQuantity,
                                        reason: `Estorno da venda ${saleId}: ${cancellationReason}`,
                                        date
                                    }).onerror = (event) => captureError(event.target.error);
                                });
                                setResult({ sale: cancelledSale });
                            };
                        });
                    };
                };
            }
        );
    }

    function salvarDespesa(input) {
        const description = String(input && input.descricao || "").trim();
        const category = String(input && input.categoria || "").trim();
        const date = String(input && input.data || "");
        const amount = Number(input && input.valor);
        const amountCents = Math.round(amount * 100);

        if (!description || description.length > 160) {
            throw new Error("A descrição da despesa deve ter entre 1 e 160 caracteres.");
        }
        if (!category) {
            throw new Error("Selecione uma categoria para a despesa.");
        }
        if (!Number.isFinite(Date.parse(date))) {
            throw new Error("Informe uma data válida para a despesa.");
        }
        if (!Number.isFinite(amount) || amount <= 0 || !Number.isSafeInteger(amountCents)) {
            throw new Error("O valor da despesa deve ser maior que zero e válido.");
        }

        const expense = {
            id: input.id || gerarId(),
            date,
            description,
            category,
            amount: amountCents / 100
        };

        return executarTransacao(["expenses"], "readwrite", (transaction, setResult, abort, captureError) => {
            const request = transaction.objectStore("expenses").add(expense);
            request.onsuccess = () => setResult(expense);
            request.onerror = () => captureError(request.error);
        });
    }

    function obterEsquema() {
        return abrirBanco().then((db) => ({
            name: NOME_BANCO_DADOS,
            version: db.version,
            stores: Array.from(db.objectStoreNames)
        }));
    }

    function salvarRegistro(nomeArmazenamento, registro) {
        if (!NOMES_ARMAZENAMENTOS.includes(nomeArmazenamento)) {
            return Promise.reject(new Error("Tipo de registro desconhecido."));
        }
        if (!registro || !registro.id) {
            return Promise.reject(new Error("O registro precisa possuir um identificador."));
        }
        return executarTransacao([nomeArmazenamento], "readwrite", (transaction, setResult, abort, captureError) => {
            const request = transaction.objectStore(nomeArmazenamento).put(registro);
            request.onsuccess = () => setResult(registro);
            request.onerror = () => captureError(request.error);
        });
    }

    function excluirRegistro(nomeArmazenamento, id) {
        if (!NOMES_ARMAZENAMENTOS.includes(nomeArmazenamento)) {
            return Promise.reject(new Error("Tipo de registro desconhecido."));
        }
        return executarTransacao([nomeArmazenamento], "readwrite", (transaction, setResult, abort, captureError) => {
            const request = transaction.objectStore(nomeArmazenamento).delete(id);
            request.onsuccess = () => setResult(true);
            request.onerror = () => captureError(request.error);
        });
    }

    return {
        abrirBanco,
        listarTodos,
        listarProdutos,
        obterProduto,
        salvarProduto,
        importarProdutos,
        gerarId,
        registrarMovimentacaoEstoque,
        salvarVendaComEstoque,
        cancelarVendaComEstorno,
        salvarDespesa,
        exportarDadosBackup,
        restaurarDadosBackup,
        limparHistoricoMantendoEstoque,
        zerarSistema,
        obterEsquema,
        salvarRegistro,
        excluirRegistro,
        nomesArmazenamentos: NOMES_ARMAZENAMENTOS
    };
})();
