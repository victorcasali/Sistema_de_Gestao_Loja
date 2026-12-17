window.ServicoBackup = (() => {
    const FORMATO_BACKUP = "raiz-loja-backup";
    const VERSAO_FORMATO = 1;
    const TIPOS_MOVIMENTACAO = new Set(["entry", "exit", "loss", "adjustment", "sale", "saleReturn"]);
    const FORMAS_PAGAMENTO = new Set(["cash", "pix", "debit", "credit", "transfer", "other"]);
    const CANAIS_VENDA = new Set(["physical", "whatsapp", "instagram", "barracao"]);
    const FUNCIONARIOS = new Set(["Indiara", "Pamela", "NegoDom"]);
    const STATUS_VENDA = new Set(["completed", "cancelled"]);

    function objetoValido(valor) {
        return valor !== null && typeof valor === "object" && !Array.isArray(valor);
    }

    function textoObrigatorio(valor, campo) {
        if (typeof valor !== "string" || !valor.trim()) {
            throw new Error(`O campo "${campo}" do backup está ausente ou inválido.`);
        }
    }

    function numeroValido(valor, campo, permitirZero) {
        if (
            typeof valor !== "number"
            || !Number.isFinite(valor)
            || valor < 0
            || (!permitirZero && valor === 0)
        ) {
            throw new Error(`O campo "${campo}" do backup deve ser um número ${permitirZero ? "igual ou maior que zero" : "maior que zero"}.`);
        }
    }

    function dataValida(valor, campo) {
        if (typeof valor !== "string" || !Number.isFinite(Date.parse(valor))) {
            throw new Error(`A data "${campo}" do backup é inválida.`);
        }
    }

    function validarDataImagem(valor) {
        if (valor === null || valor === undefined) {
            return null;
        }
        if (typeof valor !== "string") {
            throw new Error("Uma imagem do backup não está em um formato válido.");
        }

        const resultado = valor.match(/^data:(image\/(?:png|jpeg|webp|gif));base64,([A-Za-z0-9+/]*={0,2})$/);
        if (!resultado) {
            throw new Error("Uma imagem do backup não está em um formato compatível.");
        }

        let binario;
        try {
            binario = atob(resultado[2]);
        } catch {
            throw new Error("Uma imagem do backup está corrompida.");
        }
        const bytes = new Uint8Array(binario.length);
        for (let indice = 0; indice < binario.length; indice += 1) {
            bytes[indice] = binario.charCodeAt(indice);
        }
        return new Blob([bytes], { type: resultado[1] });
    }

    function blobParaDataURL(blob) {
        if (blob === null || blob === undefined) {
            return Promise.resolve(null);
        }
        if (!(blob instanceof Blob)) {
            throw new Error("Uma imagem salva no sistema não pôde ser incluída no backup.");
        }
        return new Promise((resolve, reject) => {
            const leitor = new FileReader();
            leitor.onload = () => resolve(leitor.result);
            leitor.onerror = () => reject(leitor.error || new Error("Não foi possível ler uma imagem para o backup."));
            leitor.readAsDataURL(blob);
        });
    }

    async function criarBackup() {
        const dados = await window.BancoDados.exportarDadosBackup();
        dados.products = await Promise.all(dados.products.map(async (produto) => ({
            ...produto,
            image: await blobParaDataURL(produto.image)
        })));
        return {
            formato: FORMATO_BACKUP,
            versao: VERSAO_FORMATO,
            exportadoEm: new Date().toISOString(),
            dados
        };
    }

    function validarIdentificadores(registros, nomeLista) {
        const identificadores = new Set();
        registros.forEach((registro, indice) => {
            if (!objetoValido(registro)) {
                throw new Error(`O registro ${indice + 1} de "${nomeLista}" não é válido.`);
            }
            textoObrigatorio(registro.id, `${nomeLista}.id`);
            if (identificadores.has(registro.id)) {
                throw new Error(`O backup contém identificadores repetidos em "${nomeLista}".`);
            }
            identificadores.add(registro.id);
        });
        return identificadores;
    }

    async function prepararRestauracao(texto) {
        let backup;
        try {
            backup = JSON.parse(texto);
        } catch {
            throw new Error("O arquivo não contém um JSON válido.");
        }
        if (
            !objetoValido(backup)
            || backup.formato !== FORMATO_BACKUP
            || backup.versao !== VERSAO_FORMATO
            || !objetoValido(backup.dados)
        ) {
            throw new Error("Este arquivo não é um backup compatível do sistema.");
        }

        const nomesArmazenamentos = window.BancoDados.nomesArmazenamentos;
        const nomesBase = ["products", "variations", "stockMovements", "sales", "saleItems", "expenses"];
        if (nomesBase.some((nome) => !Array.isArray(backup.dados[nome]))) {
            throw new Error("O backup está incompleto ou contém listas de dados inesperadas.");
        }

        const dados = { ...backup.dados };
        nomesArmazenamentos.forEach((nome) => {
            if (!Array.isArray(dados[nome])) {
                dados[nome] = [];
            }
        });
        dados.products = await Promise.all(dados.products.map(async (produto) => ({
            ...produto,
            image: await validarDataImagem(produto.image)
        })));
        const idsProdutos = validarIdentificadores(dados.products, "products");
        const idsVariacoes = validarIdentificadores(dados.variations, "variations");
        const idsVendas = validarIdentificadores(dados.sales, "sales");
        validarIdentificadores(dados.saleItems, "saleItems");
        validarIdentificadores(dados.stockMovements, "stockMovements");
        validarIdentificadores(dados.expenses, "expenses");
        nomesArmazenamentos.filter((nome) => !nomesBase.includes(nome)).forEach((nome) => {
            validarIdentificadores(dados[nome], nome);
        });

        const codigosProdutos = new Set();
        dados.products.forEach((produto) => {
            textoObrigatorio(produto.name, "products.name");
            textoObrigatorio(produto.category, "products.category");
            textoObrigatorio(produto.code, "products.code");
            textoObrigatorio(produto.codeKey, "products.codeKey");
            if (codigosProdutos.has(produto.codeKey)) {
                throw new Error("O backup contém códigos de produto repetidos.");
            }
            codigosProdutos.add(produto.codeKey);
            if (produto.image !== null && !(produto.image instanceof Blob)) {
                throw new Error("Uma imagem do backup não pôde ser preparada.");
            }
        });

        const variacoesPorId = new Map();
        dados.variations.forEach((variacao) => {
            if (!idsProdutos.has(variacao.productId)) {
                throw new Error("Uma variação do backup aponta para um produto inexistente.");
            }
            textoObrigatorio(variacao.name, "variations.name");
            textoObrigatorio(variacao.unit, "variations.unit");
            numeroValido(variacao.cost, "variations.cost", true);
            numeroValido(variacao.salePrice, "variations.salePrice", true);
            numeroValido(variacao.stock, "variations.stock", true);
            numeroValido(variacao.minimumStock, "variations.minimumStock", true);
            variacoesPorId.set(variacao.id, variacao);
        });

        dados.sales.forEach((venda) => {
            dataValida(venda.date, "sales.date");
            if (!STATUS_VENDA.has(venda.status)) {
                throw new Error("Uma venda do backup tem um status desconhecido.");
            }
            if (venda.status === "cancelled") {
                dataValida(venda.cancelledAt, "sales.cancelledAt");
                textoObrigatorio(venda.cancellationReason, "sales.cancellationReason");
            }
            if (venda.employee !== undefined && !FUNCIONARIOS.has(venda.employee)) {
                throw new Error("Uma venda do backup contém um vendedor desconhecido.");
            }
            const canalInvalido = venda.channel !== undefined
                && venda.channel !== null
                && venda.channel !== ""
                && !CANAIS_VENDA.has(venda.channel);
            if (!FORMAS_PAGAMENTO.has(venda.paymentMethod) || canalInvalido) {
                throw new Error("Uma venda do backup tem forma de pagamento ou canal inválido.");
            }
            ["subtotal", "discountAmount", "total"].forEach((campo) => {
                numeroValido(venda[campo], `sales.${campo}`, true);
            });
            if (
                typeof venda.discountPercent !== "number"
                || !Number.isFinite(venda.discountPercent)
                || venda.discountPercent < 0
                || venda.discountPercent > 100
            ) {
                throw new Error("Uma venda do backup tem um desconto inválido.");
            }
        });

        dados.saleItems.forEach((item) => {
            if (!idsVendas.has(item.saleId) || !idsProdutos.has(item.productId)) {
                throw new Error("Um item vendido no backup aponta para dados inexistentes.");
            }
            const variacao = variacoesPorId.get(item.variationId);
            if (!idsVariacoes.has(item.variationId) || variacao.productId !== item.productId) {
                throw new Error("Um item vendido no backup aponta para uma variação incompatível.");
            }
            numeroValido(item.quantity, "saleItems.quantity", false);
            numeroValido(item.unitPrice, "saleItems.unitPrice", true);
            numeroValido(item.total, "saleItems.total", true);
            if (item.unitCost !== undefined) {
                numeroValido(item.unitCost, "saleItems.unitCost", true);
            }
        });

        dados.stockMovements.forEach((movimentacao) => {
            const variacao = variacoesPorId.get(movimentacao.variationId);
            if (
                !idsProdutos.has(movimentacao.productId)
                || !idsVariacoes.has(movimentacao.variationId)
                || variacao.productId !== movimentacao.productId
            ) {
                throw new Error("Uma movimentação do backup aponta para produto ou variação inexistente.");
            }
            if (!TIPOS_MOVIMENTACAO.has(movimentacao.type)) {
                throw new Error("O backup contém um tipo de movimentação desconhecido.");
            }
            dataValida(movimentacao.date, "stockMovements.date");
            textoObrigatorio(movimentacao.reason, "stockMovements.reason");
            numeroValido(movimentacao.quantity, "stockMovements.quantity", true);
            if (movimentacao.saleId && !idsVendas.has(movimentacao.saleId)) {
                throw new Error("Uma baixa de estoque do backup aponta para uma venda inexistente.");
            }
        });

        dados.expenses.forEach((despesa) => {
            dataValida(despesa.date, "expenses.date");
            textoObrigatorio(despesa.description, "expenses.description");
            textoObrigatorio(despesa.category, "expenses.category");
            numeroValido(despesa.amount, "expenses.amount", false);
        });

        return dados;
    }

    return {
        criarBackup,
        prepararRestauracao
    };
})();
