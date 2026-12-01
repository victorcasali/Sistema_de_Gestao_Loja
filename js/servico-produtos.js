window.ServicoProdutos = (() => {
    const unidadesValidas = new Set(["un", "kg", "g", "l", "ml", "pacote", "caixa", "par", "m"]);

    function gerarId() {
        return window.BancoDados.gerarId();
    }

    function textoObrigatorio(value, label) {
        const text = String(value || "").trim();

        if (!text) {
            throw new Error(`Preencha o campo ${label}.`);
        }

        return text;
    }

    function numeroNaoNegativo(value, label) {
        if (value === null || value === undefined || String(value).trim() === "") {
            throw new Error(`Preencha o campo ${label}.`);
        }

        const number = Number(value);
        if (!Number.isFinite(number) || number < 0) {
            throw new Error(`${label} deve ser um número igual ou maior que zero.`);
        }

        return number;
    }

    function normalizarVariacao(variation, existingVariations, productId, timestamp) {
        const variationId = variation.id || gerarId();

        if (variation.id && !existingVariations.some((item) => item.id === variation.id)) {
            throw new Error("Não foi possível identificar uma das variações deste produto.");
        }

        const unit = textoObrigatorio(variation.unit, "unidade de medida");
        if (!unidadesValidas.has(unit)) {
            throw new Error("Selecione uma unidade de medida válida.");
        }

        const existing = existingVariations.find((item) => item.id === variationId);

        return {
            id: variationId,
            productId,
            name: textoObrigatorio(variation.name, "nome da variação"),
            cost: numeroNaoNegativo(variation.cost, "custo de aquisição"),
            salePrice: numeroNaoNegativo(variation.salePrice, "preço de venda"),
            stock: existing ? existing.stock : numeroNaoNegativo(variation.stock, "quantidade em estoque"),
            minimumStock: numeroNaoNegativo(variation.minimumStock, "estoque mínimo"),
            unit,
            active: existing ? existing.active !== false : true,
            createdAt: existing ? existing.createdAt : timestamp,
            updatedAt: timestamp
        };
    }

    async function listarProdutos(options) {
        const settings = options || {};
        const query = String(settings.search || "").trim().toLocaleLowerCase("pt-BR");
        const status = settings.status || "active";
        const products = await window.BancoDados.listarProdutos();

        return products
            .filter((product) => {
                if (status === "active" && !product.active) {
                    return false;
                }
                if (status === "inactive" && product.active) {
                    return false;
                }

                const searchable = `${product.name} ${product.category} ${product.code}`.toLocaleLowerCase("pt-BR");
                return !query || searchable.includes(query);
            })
            .sort((first, second) => first.name.localeCompare(second.name, "pt-BR"));
    }

    async function obterProduto(productId) {
        return window.BancoDados.obterProduto(productId);
    }

    async function salvarProduto(input) {
        const productId = input.id || gerarId();
        const existingProduct = input.id ? await obterProduto(input.id) : null;

        if (input.id && !existingProduct) {
            throw new Error("O produto que você tentou editar não foi encontrado.");
        }

        if (!Array.isArray(input.variations) || input.variations.length === 0) {
            throw new Error("Cadastre pelo menos uma variação completa antes de salvar o produto.");
        }

        const timestamp = new Date().toISOString();
        const existingVariations = existingProduct ? existingProduct.variations : [];
        const variations = input.variations.map((variation) => (
            normalizarVariacao(variation, existingVariations, productId, timestamp)
        ));
        const code = textoObrigatorio(input.code, "código");
        const image = input.image === undefined
            ? (existingProduct ? existingProduct.image : null)
            : input.image;

        if (image && !(image instanceof Blob)) {
            throw new Error("A imagem selecionada não é válida.");
        }

        const product = {
            id: productId,
            name: textoObrigatorio(input.name, "nome"),
            category: textoObrigatorio(input.category, "categoria"),
            code,
            codeKey: code.toLocaleUpperCase("pt-BR"),
            image: image || null,
            description: String(input.description || "").trim(),
            active: input.active === undefined
                ? (existingProduct ? existingProduct.active !== false : true)
                : Boolean(input.active),
            createdAt: existingProduct ? existingProduct.createdAt : timestamp,
            updatedAt: timestamp,
            variations
        };

        try {
            return await window.BancoDados.salvarProduto(product);
        } catch (error) {
            if (error && error.name === "ConstraintError") {
                throw new Error("Já existe um produto cadastrado com esse código.");
            }
            throw error;
        }
    }

    async function importarProdutos(jsonText) {
        let payload;
        try {
            payload = JSON.parse(String(jsonText).replace(/^\uFEFF/, ""));
        } catch {
            throw new Error("O arquivo não contém um JSON válido.");
        }

        const source = Array.isArray(payload)
            ? payload
            : payload && Array.isArray(payload.products)
                ? payload.products
                : null;
        if (!source || source.length === 0) {
            throw new Error('O JSON precisa conter uma lista de produtos ou uma propriedade "products" com essa lista.');
        }

        const currentProducts = await window.BancoDados.listarProdutos();
        const usedCodes = new Set(currentProducts.map((product) => (
            product.codeKey || String(product.code).toLocaleUpperCase("pt-BR")
        )));
        const timestamp = new Date().toISOString();
        const importedCodes = new Set();
        const products = source.map((item, index) => {
            const productNumber = index + 1;
            if (!item || typeof item !== "object" || Array.isArray(item)) {
                throw new Error(`O produto ${productNumber} precisa ser um objeto JSON.`);
            }
            if (item.image) {
                throw new Error(`O produto ${productNumber}: imagens não são importadas pelo JSON; você pode adicioná-las depois na edição do produto.`);
            }

            let code;
            let codeKey;
            let name;
            let category;
            let variations;
            try {
                name = textoObrigatorio(item.name, "nome");
                category = textoObrigatorio(item.category, "categoria");
                code = textoObrigatorio(item.code, "código");
                codeKey = code.toLocaleUpperCase("pt-BR");
                if (usedCodes.has(codeKey) || importedCodes.has(codeKey)) {
                    throw new Error(`O código "${code}" já está cadastrado ou repetido no arquivo.`);
                }
                if (!Array.isArray(item.variations) || item.variations.length === 0) {
                    throw new Error("Cadastre pelo menos uma variação.");
                }
                importedCodes.add(codeKey);

                const productId = gerarId();
                variations = item.variations.map((variation) => (
                    normalizarVariacao(variation, [], productId, timestamp)
                ));
                return {
                    id: productId,
                    name,
                    category,
                    code,
                    codeKey,
                    image: null,
                    description: String(item.description || "").trim(),
                    active: true,
                    createdAt: timestamp,
                    updatedAt: timestamp,
                    variations
                };
            } catch (error) {
                throw new Error(`Produto ${productNumber}: ${error.message}`);
            }
        });

        try {
            return await window.BancoDados.importarProdutos(products);
        } catch (error) {
            if (error && error.name === "ConstraintError") {
                throw new Error("A importação foi cancelada porque um código ou identificador já está cadastrado. Nenhum produto do arquivo foi importado.");
            }
            throw error;
        }
    }

    async function definirAtivo(productId, active) {
        const product = await obterProduto(productId);

        if (!product) {
            throw new Error("O produto não foi encontrado.");
        }

        return salvarProduto({ ...product, active: Boolean(active) });
    }

    return {
        listarProdutos,
        obterProduto,
        salvarProduto,
        importarProdutos,
        definirAtivo
    };
})();

