window.TelaProdutos = (() => {
    const pageSize = 20;
    const unidades = [
        ["un", "Unidade"],
        ["kg", "Quilograma (kg)"],
        ["g", "Grama (g)"],
        ["l", "Litro (L)"],
        ["ml", "Mililitro (ml)"],
        ["pacote", "Pacote"],
        ["caixa", "Caixa"],
        ["par", "Par"],
        ["m", "Metro (m)"]
    ];
    const fieldLabels = {
        productName: "nome do produto",
        productCategory: "categoria",
        productCode: "código",
        variationName: "nome ou características da variação",
        variationCost: "custo de aquisição",
        variationPrice: "preço de venda",
        variationStock: "quantidade em estoque",
        variationMinimumStock: "estoque mínimo",
        variationUnit: "unidade de medida"
    };

    let root;
    let products = [];
    let currentPage = 1;
    let sortColumn;
    let sortDirection = "asc";
    let listObjectUrls = [];
    let previewObjectUrl;

    function escaparHTML(value) {
        const element = document.createElement("span");
        element.textContent = String(value ?? "");
        return element.innerHTML;
    }

    function formatarQuantidadeEstoque(value) {
        return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(Number(value) || 0);
    }

    function liberarImagensDaLista() {
        listObjectUrls.forEach((url) => URL.revokeObjectURL(url));
        listObjectUrls = [];
    }

    function definirMensagemFormulario(message, type) {
        const messageElement = root.querySelector("#product-form-message");
        if (!messageElement) {
            return;
        }

        messageElement.textContent = message || "";
        const tipoMensagem = type === "error" ? "erro" : "sucesso";
        messageElement.className = message
            ? `mensagem-formulario mensagem-formulario-${tipoMensagem}`
            : "mensagem-formulario";
    }

    function renderizarVariacao(variation, number) {
        const item = variation || {};
        const selectedUnit = item.unit || "";
        const stockReadOnly = Boolean(item.id);

        return `
            <fieldset class="cartao-variacao">
                <legend>Variação ${number}</legend>
                <input type="hidden" name="variationId" value="${escaparHTML(item.id || "")}">
                <div class="grade-variacoes">
                    <label class="campo-formulario nome-variacao">
                        <span>Nome ou características <b aria-hidden="true">*</b></span>
                        <input name="variationName" type="text" maxlength="100" value="${escaparHTML(item.name || "")}" placeholder="Ex.: Branca pequena" required>
                    </label>
                    <label class="campo-formulario">
                        <span>Custo de aquisição <b aria-hidden="true">*</b></span>
                        <input name="variationCost" type="number" min="0" step="0.01" value="${item.cost ?? ""}" placeholder="0,00" required>
                    </label>
                    <label class="campo-formulario">
                        <span>Preço de venda <b aria-hidden="true">*</b></span>
                        <input name="variationPrice" type="number" min="0" step="0.01" value="${item.salePrice ?? ""}" placeholder="0,00" required>
                    </label>
                    <label class="campo-formulario">
                        <span>Quantidade em estoque <b aria-hidden="true">*</b></span>
                        <input name="variationStock" type="number" min="0" step="any" value="${item.stock ?? ""}" placeholder="0" required ${stockReadOnly ? "readonly" : ""}>
                        ${stockReadOnly ? '<small class="ajuda-campo">Para alterar o saldo, use o módulo Estoque.</small>' : ""}
                    </label>
                    <label class="campo-formulario">
                        <span>Estoque mínimo <b aria-hidden="true">*</b></span>
                        <input name="variationMinimumStock" type="number" min="0" step="any" value="${item.minimumStock ?? ""}" placeholder="0" required>
                    </label>
                    <label class="campo-formulario">
                        <span>Unidade de medida <b aria-hidden="true">*</b></span>
                        <select name="variationUnit" required>
                            <option value="">Selecione</option>
                            ${unidades.map(([value, label]) => `
                                <option value="${value}" ${selectedUnit === value ? "selected" : ""}>${label}</option>
                            `).join("")}
                        </select>
                    </label>
                </div>
                <button class="botao-remover-variacao" type="button" data-action="remove-variation" aria-label="Remover variação ${number}" ${number === 1 ? "disabled" : ""}>Remover variação</button>
            </fieldset>
        `;
    }

    function renderizarFormulario(product) {
        const currentProduct = product || {};
        const variations = currentProduct.variations && currentProduct.variations.length
            ? currentProduct.variations
            : [{}];
        const hasImage = currentProduct.image instanceof Blob;

        if (previewObjectUrl) {
            URL.revokeObjectURL(previewObjectUrl);
            previewObjectUrl = undefined;
        }

        let imagePreview = '<span class="imagem-reserva">Sem imagem</span>';
        if (hasImage) {
            previewObjectUrl = URL.createObjectURL(currentProduct.image);
            imagePreview = `<img src="${previewObjectUrl}" alt="Imagem atual do produto">`;
        }

        return `
            <section class="painel-formulario-produto" aria-labelledby="product-form-title">
                <div class="cabecalho-formulario-produto">
                    <div>
                        <p class="rotulo-superior">${product ? "EDIÇÃO" : "NOVO CADASTRO"}</p>
                        <h2 id="product-form-title">${product ? "Editar produto" : "Cadastrar produto"}</h2>
                    </div>
                    <button class="botao-fechar-icone" type="button" data-action="close-form" aria-label="Fechar formulário">×</button>
                </div>
                <form id="product-form" novalidate>
                    <input type="hidden" name="productId" value="${escaparHTML(currentProduct.id || "")}">
                    <div class="grade-campos-produto">
                        <label class="campo-formulario">
                            <span>Nome do produto <b aria-hidden="true">*</b></span>
                            <input name="productName" type="text" maxlength="120" value="${escaparHTML(currentProduct.name || "")}" placeholder="Ex.: Vela artesanal" required>
                        </label>
                        <label class="campo-formulario">
                            <span>Categoria <b aria-hidden="true">*</b></span>
                            <input name="productCategory" type="text" maxlength="80" value="${escaparHTML(currentProduct.category || "")}" placeholder="Ex.: Velas" required>
                        </label>
                        <label class="campo-formulario">
                            <span>Código <b aria-hidden="true">*</b></span>
                            <input name="productCode" type="text" maxlength="50" value="${escaparHTML(currentProduct.code || "")}" placeholder="Código único do produto" required>
                        </label>
                        <div class="campo-formulario campo-imagem">
                            <span>Imagem <small>(opcional)</small></span>
                            <div class="seletor-imagem">
                                <div class="previa-imagem" id="previa-imagem">${imagePreview}</div>
                                <label class="botao-selecionar-arquivo">
                                    <span>${hasImage ? "Trocar imagem" : "Adicionar imagem"}</span>
                                    <input name="productImage" type="file" accept="image/*" aria-label="Adicionar ou trocar imagem do produto">
                                </label>
                            </div>
                            <small class="ajuda-campo">Você também pode deixar sem foto.</small>
                        </div>
                        <label class="campo-formulario campo-descricao">
                            <span>Descrição <small>(opcional)</small></span>
                            <textarea name="productDescription" rows="3" maxlength="1000" placeholder="Detalhes sobre o produto">${escaparHTML(currentProduct.description || "")}</textarea>
                        </label>
                    </div>

                    <div class="cabecalho-variacoes">
                        <div>
                            <h3>Variações</h3>
                            <p>Todo produto precisa de pelo menos uma variação completa. Preencha os campos com *; adicione outras para tamanhos, cores ou apresentações diferentes.</p>
                        </div>
                        <button class="botao-secundario botao-adicionar-variacao" type="button" data-action="add-variation">+ Adicionar variação</button>
                    </div>
                    <div id="lista-variacoes" class="lista-variacoes">
                        ${variations.map((variation, index) => renderizarVariacao(variation, index + 1)).join("")}
                    </div>

                    ${product ? `
                        <label class="caixa-selecao-ativo">
                            <input name="productActive" type="checkbox" ${currentProduct.active !== false ? "checked" : ""}>
                            <span>Produto ativo e disponível no catálogo</span>
                        </label>
                    ` : ""}

                    <div id="product-form-message" class="mensagem-formulario" role="alert"></div>
                    <div class="acoes-formulario">
                        <button class="botao-secundario" type="button" data-action="close-form">Cancelar</button>
                        <button class="botao-principal" type="submit">${product ? "Salvar alterações" : "Salvar produto"}</button>
                    </div>
                </form>
            </section>
        `;
    }

    function exibirListaProdutos() {
        const list = root.querySelector("#lista-produtos");
        if (!list) {
            return;
        }

        liberarImagensDaLista();

        if (products.length === 0) {
            const search = root.querySelector("#product-search").value.trim();
            list.innerHTML = `
                <div class="estado-vazio-produtos">
                    <span class="icone-vazio" aria-hidden="true">◇</span>
                    <h2>${search ? "Nenhum produto encontrado" : "Seu catálogo começa aqui"}</h2>
                    <p>${search
                        ? "Tente outro nome, categoria ou código."
                        : "Cadastre o primeiro produto para começar a organizar seu catálogo."}</p>
                    ${search ? "" : '<button class="botao-principal" type="button" data-action="create-product">Cadastrar produto</button>'}
                </div>
            `;
            return;
        }

        const sortedProducts = products.slice();
        if (Number.isInteger(sortColumn)) {
            const valorProduto = (product) => {
                if (sortColumn === 0) return `${product.name} ${product.code}`;
                if (sortColumn === 1) return product.category;
                if (sortColumn === 2) return product.variations.filter((variation) => variation.active !== false).length;
                if (sortColumn === 3) return product.variations
                    .filter((variation) => variation.active !== false)
                    .reduce((total, variation) => total + Number(variation.stock || 0), 0);
                if (sortColumn === 4) return product.active ? "Ativo" : "Inativo";
                return "";
            };
            sortedProducts.sort((a, b) => {
                const valorA = valorProduto(a);
                const valorB = valorProduto(b);
                const comparacao = typeof valorA === "number" && typeof valorB === "number"
                    ? valorA - valorB
                    : String(valorA).localeCompare(String(valorB), "pt-BR", { numeric: true, sensitivity: "base" });
                return (sortDirection === "desc" ? -comparacao : comparacao);
            });
        }

        const pageCount = Math.max(1, Math.ceil(sortedProducts.length / pageSize));
        currentPage = Math.min(currentPage, pageCount);
        const start = (currentPage - 1) * pageSize;
        const visibleProducts = sortedProducts.slice(start, start + pageSize);
        const rows = visibleProducts.map((product) => {
            let image = '<span class="imagem-produto-reserva" aria-hidden="true">◇</span>';
            if (product.image instanceof Blob) {
                const imageUrl = URL.createObjectURL(product.image);
                listObjectUrls.push(imageUrl);
                image = `<img class="miniatura-produto" src="${imageUrl}" alt="">`;
            }

            const activeVariations = product.variations.filter((variation) => variation.active !== false);
            const variationCount = activeVariations.length;
            const variationNames = activeVariations.map((variation) => `• ${variation.name}`).join("\n")
                || "Nenhuma variação ativa";
            const variationPreview = `Variações:\n${variationNames}`;
            const statusClass = product.active ? "status-produto-ativo" : "status-produto-inativo";
            const statusText = product.active ? "Ativo" : "Inativo";
            const actionLabel = product.active ? "Desativar" : "Ativar";
            const escapedName = escaparHTML(product.name);
            const stockTotal = activeVariations.reduce((total, variation) => total + Number(variation.stock || 0), 0);
            const stockClass = stockTotal > 0 ? "status-estoque-produto-completo" : "status-estoque-produto-vazio";
            const stockText = stockTotal > 0 ? "Em estoque" : "Sem estoque";

            return `
                <tr>
                    <td>
                        <div class="nome-produto-tabela">
                            ${image}
                            <span><strong>${escapedName}</strong><small>${escaparHTML(product.code)}</small></span>
                        </div>
                    </td>
                    <td>${escaparHTML(product.category)}</td>
                    <td>
                        <span
                            class="previa-variacoes"
                            title="${escaparHTML(variationPreview)}"
                            aria-label="${escaparHTML(variationPreview)}"
                            role="note"
                            tabindex="0"
                        >${variationCount} ${variationCount === 1 ? "variação" : "variações"}</span>
                    </td>
                    <td><span class="status-estoque-produto ${stockClass}">${stockText} · ${formatarQuantidadeEstoque(stockTotal)}</span></td>
                    <td><span class="status-produto ${statusClass}">${statusText}</span></td>
                    <td class="acoes-produto">
                        <button class="acao-textual" type="button" data-action="edit-product" data-id="${escaparHTML(product.id)}">Editar</button>
                        <button class="acao-textual ${product.active ? "acao-textual-perigo" : ""}" type="button" data-action="toggle-product" data-id="${escaparHTML(product.id)}" data-active="${product.active ? "true" : "false"}">${actionLabel}</button>
                    </td>
                </tr>
            `;
        }).join("");

        list.innerHTML = `
            <div class="area-tabela-produtos">
                <table class="tabela-produtos">
                    <thead>
                        <tr>${window.InteracaoTabelas.criarCabecalhos(
                            ["Produto", "Categoria", "Variações", "Estoque", "Status", "Ações"],
                            "products",
                            sortColumn,
                            sortDirection,
                            [5]
                        )}</tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
            <p class="contagem-produtos">${products.length} ${products.length === 1 ? "produto encontrado" : "produtos encontrados"}</p>
            ${pageCount > 1 ? `
                <nav class="paginacao-lista" aria-label="Paginação dos produtos">
                    <span>Mostrando ${start + 1}–${Math.min(start + pageSize, products.length)} de ${products.length} produtos</span>
                    <div>
                        <button class="botao-secundario" type="button" data-product-page="-1" ${currentPage <= 1 ? "disabled" : ""}>Anterior</button>
                        <span>Página ${currentPage} de ${pageCount}</span>
                        <button class="botao-secundario" type="button" data-product-page="1" ${currentPage >= pageCount ? "disabled" : ""}>Próxima</button>
                    </div>
                </nav>
            ` : ""}
        `;
    }

    async function atualizarProdutos() {
        currentPage = 1;
        const search = root.querySelector("#product-search").value;
        const status = root.querySelector("#status-produto").value;

        try {
            products = await window.ServicoProdutos.listarProdutos({ search, status });
            exibirListaProdutos();
            return true;
        } catch (error) {
            root.querySelector("#lista-produtos").innerHTML = `
                <div class="erro-armazenamento" role="alert">
                    <strong>Não foi possível carregar os produtos.</strong>
                    <span>${escaparHTML(error.message || "Erro desconhecido no armazenamento local.")}</span>
                </div>
            `;
            return false;
        }
    }

    function exibirFormulario(product) {
        const formContainer = root.querySelector("#product-form-container");
        formContainer.innerHTML = renderizarFormulario(product);
        formContainer.scrollIntoView({ behavior: "smooth", block: "start" });
        formContainer.querySelector('[name="productName"]').focus();
    }

    function fecharFormulario() {
        root.querySelector("#product-form-container").innerHTML = "";
        if (previewObjectUrl) {
            URL.revokeObjectURL(previewObjectUrl);
            previewObjectUrl = undefined;
        }
    }

    function atualizarBotoesRemoverVariacao() {
        const variationCards = root.querySelectorAll(".cartao-variacao");
        variationCards.forEach((card, index) => {
            const number = index + 1;
            card.querySelector("legend").textContent = `Variação ${number}`;
            const removeButton = card.querySelector('[data-action="remove-variation"]');
            removeButton.disabled = variationCards.length <= 1;
            removeButton.setAttribute("aria-label", `Remover variação ${number}`);
        });
    }

    function exibirMensagemLista(message, type) {
        const container = root.querySelector("#retorno-produtos");
        container.textContent = message;
        const tipoRetorno = type === "error" ? "erro" : "sucesso";
        container.className = message ? `retorno-produtos retorno-produtos-${tipoRetorno}` : "retorno-produtos";
    }

    function lerFormulario(form) {
        const variations = Array.from(form.querySelectorAll(".cartao-variacao")).map((card) => ({
            id: card.querySelector('[name="variationId"]').value || undefined,
            name: card.querySelector('[name="variationName"]').value,
            cost: card.querySelector('[name="variationCost"]').value,
            salePrice: card.querySelector('[name="variationPrice"]').value,
            stock: card.querySelector('[name="variationStock"]').value,
            minimumStock: card.querySelector('[name="variationMinimumStock"]').value,
            unit: card.querySelector('[name="variationUnit"]').value
        }));

        const imageInput = form.querySelector('[name="productImage"]');
        const selectedImage = imageInput.files[0];

        if (selectedImage && !selectedImage.type.startsWith("image/")) {
            throw new Error("Selecione um arquivo de imagem válido.");
        }

        return {
            id: form.querySelector('[name="productId"]').value || undefined,
            name: form.querySelector('[name="productName"]').value,
            category: form.querySelector('[name="productCategory"]').value,
            code: form.querySelector('[name="productCode"]').value,
            description: form.querySelector('[name="productDescription"]').value,
            image: selectedImage || undefined,
            active: form.elements.productActive ? form.elements.productActive.checked : true,
            variations
        };
    }

    async function enviarFormulario(event) {
        event.preventDefault();
        const form = event.target;
        if (form.querySelectorAll(".cartao-variacao").length === 0) {
            definirMensagemFormulario("Adicione e preencha pelo menos uma variação antes de salvar o produto.", "error");
            return;
        }

        if (!form.reportValidity()) {
            const invalidField = Array.from(form.querySelectorAll("input, select, textarea"))
                .find((field) => !field.checkValidity());
            const variationCard = invalidField && invalidField.closest(".cartao-variacao");
            const label = invalidField && fieldLabels[invalidField.name]
                ? fieldLabels[invalidField.name]
                : "os campos obrigatórios";
            const variationNumber = variationCard
                ? Array.from(form.querySelectorAll(".cartao-variacao")).indexOf(variationCard) + 1
                : 0;
            const message = variationNumber
                ? `Complete a variação ${variationNumber} antes de salvar. Confira o campo "${label}" e os demais campos marcados com *.`
                : `Confira o campo "${label}" e preencha um valor válido.`;
            definirMensagemFormulario(message, "error");
            if (invalidField) {
                invalidField.focus();
            }
            return;
        }

        const submitButton = form.querySelector('[type="submit"]');
        const originalButtonText = submitButton.textContent;
        submitButton.disabled = true;
        submitButton.textContent = "Salvando...";
        definirMensagemFormulario("", "");

        try {
            const savedProduct = await window.ServicoProdutos.salvarProduto(lerFormulario(form));

            root.querySelector("#product-search").value = "";
            root.querySelector("#status-produto").value = savedProduct.active ? "active" : "inactive";
            const listUpdated = await atualizarProdutos();

            if (!listUpdated || !products.some((product) => product.id === savedProduct.id)) {
                form.querySelector('[name="productId"]').value = savedProduct.id;
                form.querySelectorAll(".cartao-variacao").forEach((card, index) => {
                    card.querySelector('[name="variationId"]').value = savedProduct.variations[index].id;
                });
                root.querySelector("#product-form-title").textContent = "Editar produto";
                root.querySelector(".cabecalho-formulario-produto .rotulo-superior").textContent = "EDIÇÃO";
                submitButton.textContent = "Salvar alterações";
                definirMensagemFormulario("O produto foi salvo, mas não apareceu na lista. Seus dados continuam no formulário; tente atualizar a lista.", "error");
                return;
            }

            fecharFormulario();
            exibirMensagemLista(`Produto "${savedProduct.name}" salvo com sucesso.`, "success");
            root.querySelector("#lista-produtos").scrollIntoView({ behavior: "smooth", block: "nearest" });
        } catch (error) {
            definirMensagemFormulario(error.message || "Não foi possível salvar o produto.", "error");
        } finally {
            if (form.isConnected) {
                submitButton.disabled = false;
                if (submitButton.textContent === "Salvando...") {
                    submitButton.textContent = originalButtonText;
                }
            }
        }
    }

    async function importarArquivo(event) {
        const input = event.target;
        const importRoot = root;
        const file = input.files[0];
        if (!file) {
            return;
        }

        if (!file.name.toLocaleLowerCase("pt-BR").endsWith(".json")) {
            exibirMensagemLista("Selecione um arquivo com extensão .json.", "error");
            input.value = "";
            return;
        }

        const importButton = root.querySelector('[data-action="import-products"]');
        importButton.disabled = true;
        importButton.textContent = "Importando...";
        exibirMensagemLista("", "");

        try {
            const importedProducts = await window.ServicoProdutos.importarProdutos(await file.text());
            if (!importRoot.isConnected) {
                return;
            }
            root.querySelector("#product-search").value = "";
            root.querySelector("#status-produto").value = "active";
            const listUpdated = await atualizarProdutos();
            const message = `${importedProducts.length} ${importedProducts.length === 1 ? "produto importado" : "produtos importados"} com sucesso.`;
            exibirMensagemLista(
                listUpdated
                    ? `${message}${importedProducts.some((product) => product.variations.some((variation) => variation.stock > 0)) ? " Os saldos iniciais também foram registrados no histórico do estoque." : ""}`
                    : `${message} Atualize a lista para visualizar os produtos.`,
                listUpdated ? "success" : "error"
            );
        } catch (error) {
            exibirMensagemLista(error.message || "Não foi possível importar o arquivo.", "error");
        } finally {
            importButton.disabled = false;
            importButton.textContent = "Importar JSON";
            input.value = "";
        }
    }

    async function executarAcao(event) {
        const pageButton = event.target.closest("[data-product-page]");
        if (pageButton && !pageButton.disabled) {
            currentPage += Number(pageButton.dataset.productPage);
            exibirListaProdutos();
            return;
        }

        const sortButton = event.target.closest("[data-table-sort='products']");
        if (sortButton) {
            const column = Number(sortButton.dataset.sortColumn);
            sortDirection = sortColumn === column && sortDirection === "asc" ? "desc" : "asc";
            sortColumn = column;
            currentPage = 1;
            exibirListaProdutos();
            return;
        }

        const button = event.target.closest("[data-action]");
        if (!button || !root.contains(button)) {
            return;
        }

        const productId = button.dataset.id;

        try {
            if (button.dataset.action === "import-products") {
                root.querySelector("#product-import-input").click();
            } else if (button.dataset.action === "create-product") {
                exibirMensagemLista("", "");
                exibirFormulario(null);
            } else if (button.dataset.action === "close-form") {
                fecharFormulario();
            } else if (button.dataset.action === "add-variation") {
                const variationList = root.querySelector("#lista-variacoes");
                variationList.insertAdjacentHTML(
                    "beforeend",
                    renderizarVariacao({}, variationList.querySelectorAll(".cartao-variacao").length + 1)
                );
                atualizarBotoesRemoverVariacao();
                variationList.lastElementChild.querySelector('[name="variationName"]').focus();
            } else if (button.dataset.action === "remove-variation") {
                const variationList = root.querySelector("#lista-variacoes");
                if (variationList.querySelectorAll(".cartao-variacao").length <= 1) {
                    definirMensagemFormulario("O produto precisa ter pelo menos uma variação.", "error");
                    return;
                }
                button.closest(".cartao-variacao").remove();
                atualizarBotoesRemoverVariacao();
            } else if (button.dataset.action === "edit-product") {
                const product = await window.ServicoProdutos.obterProduto(productId);
                if (!product) {
                    throw new Error("O produto não foi encontrado. Atualize a lista e tente novamente.");
                }
                exibirMensagemLista("", "");
                exibirFormulario(product);
            } else if (button.dataset.action === "toggle-product") {
                const willActivate = button.dataset.active !== "true";
                const confirmation = willActivate
                    ? `Ativar "${button.closest("tr").querySelector(".nome-produto-tabela strong").textContent}"?`
                    : `Desativar "${button.closest("tr").querySelector(".nome-produto-tabela strong").textContent}"?`;

                if (!window.confirm(confirmation)) {
                    return;
                }

                await window.ServicoProdutos.definirAtivo(productId, willActivate);
                exibirMensagemLista(willActivate ? "Produto ativado." : "Produto desativado.", "success");
                await atualizarProdutos();
            }
        } catch (error) {
            exibirMensagemLista(error.message || "A operação não pôde ser concluída.", "error");
        }
    }

    function vincularEventos() {
        root.addEventListener("click", executarAcao);
        root.addEventListener("submit", (event) => {
            if (event.target.id === "product-form") {
                enviarFormulario(event);
            }
        });
        root.addEventListener("input", (event) => {
            if (event.target.id === "product-search") {
                atualizarProdutos();
            }
        });
        root.addEventListener("change", (event) => {
            if (event.target.id === "status-produto") {
                atualizarProdutos();
            }

            if (event.target.id === "product-import-input") {
                importarArquivo(event);
            }

            if (event.target.name === "productImage") {
                const file = event.target.files[0];
                if (!file) {
                    return;
                }
                if (!file.type.startsWith("image/")) {
                    event.target.value = "";
                    definirMensagemFormulario("Selecione um arquivo de imagem válido.", "error");
                    return;
                }

                if (previewObjectUrl) {
                    URL.revokeObjectURL(previewObjectUrl);
                }
                previewObjectUrl = URL.createObjectURL(file);
                root.querySelector("#previa-imagem").innerHTML = `<img src="${previewObjectUrl}" alt="Prévia da imagem selecionada">`;
            }
        });
    }

    async function montar(container) {
        desmontar();
        root = container;
        root.innerHTML = `
            <section class="cabecalho-pagina">
                <div>
                    <p class="rotulo-superior">CATÁLOGO</p>
                    <h1>Produtos</h1>
                    <p class="descricao-pagina">Cadastre produtos e organize suas variações.</p>
                </div>
            </section>
            <div class="barra-ferramentas-produtos">
                <label class="busca-produtos">
                    <span class="visualmente-oculto">Pesquisar produtos</span>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>
                    <input id="product-search" type="search" placeholder="Pesquisar por nome, categoria ou código">
                </label>
                <label class="filtro-produtos">
                    <span class="visualmente-oculto">Filtrar por status</span>
                    <select id="status-produto">
                        <option value="active">Produtos ativos</option>
                        <option value="inactive">Produtos inativos</option>
                        <option value="all">Todos os produtos</option>
                    </select>
                </label>
                <input id="product-import-input" type="file" accept=".json,application/json" hidden>
                <button class="botao-secundario" type="button" data-action="import-products">Importar JSON</button>
                <button class="botao-principal" type="button" data-action="create-product">+ Novo produto</button>
            </div>
            <details class="ajuda-importacao-produtos">
                <summary>Formato do arquivo JSON</summary>
                <p>Use uma lista de produtos (ou um objeto com a lista na propriedade <code>products</code>). Os campos de cada produto são <code>name</code>, <code>category</code>, <code>code</code>, <code>description</code> (opcional) e <code>variations</code>.</p>
                <pre><code>[
  {
    "name": "Vela artesanal",
    "category": "Velas",
    "code": "VELA-001",
    "description": "Vela de exemplo",
    "variations": [
      {
        "name": "Branca pequena",
        "cost": 2.5,
        "salePrice": 5,
        "stock": 10,
        "minimumStock": 2,
        "unit": "un"
      }
    ]
  }
]</code></pre>
                <p>O código precisa ser único. Não inclua IDs: o sistema os gera. A unidade deve ser <code>un</code>, <code>kg</code>, <code>g</code>, <code>l</code>, <code>ml</code>, <code>pacote</code>, <code>caixa</code>, <code>par</code> ou <code>m</code>. As imagens podem ser adicionadas depois, editando o produto. A importação é completa ou não importa nenhum produto se houver erro.</p>
            </details>
            <div id="retorno-produtos" class="retorno-produtos" role="status"></div>
            <div id="product-form-container"></div>
            <section id="lista-produtos" class="lista-produtos" aria-label="Lista de produtos" aria-live="polite"></section>
            <footer class="rodape-pagina">Os produtos desativados permanecem salvos no histórico da loja.</footer>
        `;

        vincularEventos();
        await atualizarProdutos();
    }

    function desmontar() {
        liberarImagensDaLista();
        if (previewObjectUrl) {
            URL.revokeObjectURL(previewObjectUrl);
            previewObjectUrl = undefined;
        }
        root = undefined;
        currentPage = 1;
        sortColumn = undefined;
        sortDirection = "asc";
    }

    return { montar, desmontar };
})();

