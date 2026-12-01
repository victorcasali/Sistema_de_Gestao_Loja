window.StoreDB = (() => {
    const DATABASE_NAME = "raiz-loja";
    const DATABASE_VERSION = 1;
    const STORE_NAMES = [
        "products",
        "variations",
        "stockMovements",
        "sales",
        "saleItems",
        "expenses"
    ];

    let database;
    let openingDatabase;

    function createId() {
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

    function open() {
        if (database) {
            return Promise.resolve(database);
        }

        if (openingDatabase) {
            return openingDatabase;
        }

        if (!window.indexedDB) {
            return Promise.reject(new Error("Este navegador não oferece suporte ao IndexedDB."));
        }

        openingDatabase = new Promise((resolve, reject) => {
            const request = window.indexedDB.open(DATABASE_NAME, DATABASE_VERSION);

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
                database = request.result;
                database.onversionchange = () => {
                    database.close();
                    database = undefined;
                };
                resolve(database);
            };

            request.onerror = () => {
                reject(request.error || new Error("Não foi possível abrir o banco de dados."));
            };

            request.onblocked = () => {
                reject(new Error("Feche as outras abas do sistema para atualizar o banco de dados."));
            };
        }).then(
            (db) => {
                openingDatabase = undefined;
                return db;
            },
            (error) => {
                openingDatabase = undefined;
                throw error;
            }
        );

        return openingDatabase;
    }

    function runTransaction(storeNames, mode, configure) {
        return open().then((db) => new Promise((resolve, reject) => {
            const transaction = db.transaction(storeNames, mode);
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

    function getAll(storeName) {
        return runTransaction([storeName], "readonly", (transaction, setResult) => {
            const request = transaction.objectStore(storeName).getAll();
            request.onsuccess = () => setResult(request.result);
        });
    }

    function getProducts() {
        return runTransaction(["products", "variations"], "readonly", (transaction, setResult) => {
            const productsRequest = transaction.objectStore("products").getAll();
            const variationsRequest = transaction.objectStore("variations").getAll();
            let products;
            let variations;

            function setProductsIfReady() {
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
                setProductsIfReady();
            };

            variationsRequest.onsuccess = () => {
                variations = variationsRequest.result;
                setProductsIfReady();
            };
        });
    }

    function getProduct(productId) {
        return getProducts().then((products) => (
            products.find((product) => product.id === productId) || null
        ));
    }

    function saveProduct(product) {
        const storeNames = ["products", "variations", "saleItems", "stockMovements"];

        return runTransaction(storeNames, "readwrite", (transaction, setResult, abort, captureError) => {
            const productStore = transaction.objectStore("products");
            const variationStore = transaction.objectStore("variations");
            const stockMovementStore = transaction.objectStore("stockMovements");
            const existingRequest = variationStore.index("productId").getAll(product.id);

            existingRequest.onsuccess = () => {
                const existingVariations = existingRequest.result;
                const existingVariationIds = new Set(existingVariations.map((variation) => variation.id));
                const submittedIds = new Set(product.variations.map((variation) => variation.id));
                const removedVariations = existingVariations.filter((variation) => !submittedIds.has(variation.id));
                const trackWriteError = (request) => {
                    request.onerror = () => {
                        captureError(request.error || new Error("Não foi possível gravar os dados."));
                    };
                };

                const saveChanges = () => {
                    trackWriteError(productStore.put({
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
                        trackWriteError(variationStore.put({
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
                            trackWriteError(stockMovementStore.add({
                                id: createId(),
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
                    saveChanges();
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
                                    saveChanges();
                                }
                            }
                        };
                    });
                });
            };
        });
    }

    function importProducts(products) {
        if (!Array.isArray(products) || products.length === 0) {
            throw new Error("O arquivo não contém produtos para importar.");
        }

        return runTransaction(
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
                                id: createId(),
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

    function recordStockMovement(input) {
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
            id: input.id || createId(),
            productId: input.productId,
            variationId: input.variationId,
            type,
            quantity: Number(input.quantity),
            targetQuantity: input.targetQuantity === undefined ? undefined : Number(input.targetQuantity),
            reason,
            date: input.date || new Date().toISOString(),
            saleId: input.saleId || undefined
        };

        return runTransaction(["variations", "stockMovements"], "readwrite", (transaction, setResult, abort, captureError) => {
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

    function saveSaleWithStock(sale, items) {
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
                id: item.id || createId(),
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
            const productId = productByVariation.get(item.variationId);
            if (productId && productId !== item.productId) {
                throw new Error("A variação da venda não pertence ao produto selecionado.");
            }
            productByVariation.set(item.variationId, item.productId);
        });

        return runTransaction(
            ["sales", "saleItems", "variations", "stockMovements"],
            "readwrite",
            (transaction, setResult, abort, captureError) => {
                const saleStore = transaction.objectStore("sales");
                const saleItemStore = transaction.objectStore("saleItems");
                const variationStore = transaction.objectStore("variations");
                const movementStore = transaction.objectStore("stockMovements");
                const groupedItems = new Map();

                saleItems.forEach((item) => {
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
                                saleItemStore.add(item).onerror = (event) => {
                                    captureError(event.target.error);
                                };
                                const previousQuantity = remainingByVariation.get(item.variationId);
                                const newQuantity = previousQuantity - item.quantity;
                                remainingByVariation.set(item.variationId, newQuantity);
                                movementStore.add({
                                    id: createId(),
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
                            setResult({ sale: savedSale, items: saleItems });
                        }
                    };
                });
            }
        );
    }

    function getSchema() {
        return open().then((db) => ({
            name: DATABASE_NAME,
            version: db.version,
            stores: Array.from(db.objectStoreNames)
        }));
    }

    return {
        open,
        getAll,
        getProducts,
        getProduct,
        saveProduct,
        importProducts,
        createId,
        recordStockMovement,
        saveSaleWithStock,
        getSchema,
        storeNames: STORE_NAMES
    };
})();