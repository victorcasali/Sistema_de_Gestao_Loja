window.ProductsUI = (() => {
    const units = [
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
    let listObjectUrls = [];
    let previewObjectUrl;

    function escapeHTML(value) {
        const element = document.createElement("span");
        element.textContent = String(value ?? "");
        return element.innerHTML;
    }

    function revokeListImages() {
        listObjectUrls.forEach((url) => URL.revokeObjectURL(url));
        listObjectUrls = [];
    }

    function setFormMessage(message, type) {
        const messageElement = root.querySelector("#product-form-message");
        if (!messageElement) {
            return;
        }

        messageElement.textContent = message || "";
        messageElement.className = message ? `form-message form-message-${type}` : "form-message";
    }

    function renderVariation(variation, number) {
        const item = variation || {};
        const selectedUnit = item.unit || "";
        const stockReadOnly = Boolean(item.id);

        return `
            <fieldset class="variation-card">
                <legend>Variação ${number}</legend>
                <input type="hidden" name="variationId" value="${escapeHTML(item.id || "")}">
                <div class="variation-grid">
                    <label class="form-field variation-name">
                        <span>Nome ou características <b aria-hidden="true">*</b></span>
                        <input name="variationName" type="text" maxlength="100" value="${escapeHTML(item.name || "")}" placeholder="Ex.: Branca pequena" required>
                    </label>
                    <label class="form-field">
                        <span>Custo de aquisição <b aria-hidden="true">*</b></span>
                        <input name="variationCost" type="number" min="0" step="0.01" value="${item.cost ?? ""}" placeholder="0,00" required>
                    </label>
                    <label class="form-field">
                        <span>Preço de venda <b aria-hidden="true">*</b></span>
                        <input name="variationPrice" type="number" min="0" step="0.01" value="${item.salePrice ?? ""}" placeholder="0,00" required>
                    </label>
                    <label class="form-field">
                        <span>Quantidade em estoque <b aria-hidden="true">*</b></span>
                        <input name="variationStock" type="number" min="0" step="any" value="${item.stock ?? ""}" placeholder="0" required ${stockReadOnly ? "readonly" : ""}>
                        ${stockReadOnly ? '<small class="field-help">Para alterar o saldo, use o módulo Estoque.</small>' : ""}
                    </label>
                    <label class="form-field">
                        <span>Estoque mínimo <b aria-hidden="true">*</b></span>
                        <input name="variationMinimumStock" type="number" min="0" step="any" value="${item.minimumStock ?? ""}" placeholder="0" required>
                    </label>
                    <label class="form-field">
                        <span>Unidade de medida <b aria-hidden="true">*</b></span>
                        <select name="variationUnit" required>
                            <option value="">Selecione</option>
                            ${units.map(([value, label]) => `
                                <option value="${value}" ${selectedUnit === value ? "selected" : ""}>${label}</option>
                            `).join("")}
                        </select>
                    </label>
                </div>
                <button class="remove-variation-button" type="button" data-action="remove-variation" aria-label="Remover variação ${number}" ${number === 1 ? "disabled" : ""}>Remover variação</button>
            </fieldset>
        `;
    }

    function renderForm(product) {
        const currentProduct = product || {};
        const variations = currentProduct.variations && currentProduct.variations.length
            ? currentProduct.variations
            : [{}];
        const hasImage = currentProduct.image instanceof Blob;

        if (previewObjectUrl) {
            URL.revokeObjectURL(previewObjectUrl);
            previewObjectUrl = undefined;
        }

        let imagePreview = '<span class="image-placeholder">Sem imagem</span>';
        if (hasImage) {
            previewObjectUrl = URL.createObjectURL(currentProduct.image);
            imagePreview = `<img src="${previewObjectUrl}" alt="Imagem atual do produto">`;
        }

        return `
            <section class="product-form-panel" aria-labelledby="product-form-title">
                <div class="product-form-heading">
                    <div>
                        <p class="eyebrow">${product ? "EDIÇÃO" : "NOVO CADASTRO"}</p>
                        <h2 id="product-form-title">${product ? "Editar produto" : "Cadastrar produto"}</h2>
                    </div>
                    <button class="icon-close-button" type="button" data-action="close-form" aria-label="Fechar formulário">×</button>
                </div>
                <form id="product-form" novalidate>
                    <input type="hidden" name="productId" value="${escapeHTML(currentProduct.id || "")}">
                    <div class="product-fields-grid">
                        <label class="form-field">
                            <span>Nome do produto <b aria-hidden="true">*</b></span>
                            <input name="productName" type="text" maxlength="120" value="${escapeHTML(currentProduct.name || "")}" placeholder="Ex.: Vela artesanal" required>
                        </label>
                        <label class="form-field">
                            <span>Categoria <b aria-hidden="true">*</b></span>
                            <input name="productCategory" type="text" maxlength="80" value="${escapeHTML(currentProduct.category || "")}" placeholder="Ex.: Velas" required>
                        </label>
                        <label class="form-field">
                            <span>Código <b aria-hidden="true">*</b></span>
                            <input name="productCode" type="text" maxlength="50" value="${escapeHTML(currentProduct.code || "")}" placeholder="Código único do produto" required>
                        </label>
                        <div class="form-field image-field">
                            <span>Imagem <small>(opcional)</small></span>
                            <div class="image-picker">
                                <div class="image-preview" id="image-preview">${imagePreview}</div>
                                <label class="file-picker-button">
                                    <span>${hasImage ? "Trocar imagem" : "Adicionar imagem"}</span>
                                    <input name="productImage" type="file" accept="image/*" aria-label="Adicionar ou trocar imagem do produto">
                                </label>
                            </div>
                            <small class="field-help">Você também pode deixar sem foto.</small>
                        </div>
                        <label class="form-field description-field">
                            <span>Descrição <small>(opcional)</small></span>
                            <textarea name="productDescription" rows="3" maxlength="1000" placeholder="Detalhes sobre o produto">${escapeHTML(currentProduct.description || "")}</textarea>
                        </label>
                    </div>

                    <div class="variations-heading">
                        <div>
                            <h3>Variações</h3>
                            <p>Todo produto precisa de pelo menos uma variação completa. Preencha os campos com *; adicione outras para tamanhos, cores ou apresentações diferentes.</p>
                        </div>
                        <button class="secondary-button add-variation-button" type="button" data-action="add-variation">+ Adicionar variação</button>
                    </div>
                    <div id="variation-list" class="variation-list">
                        ${variations.map((variation, index) => renderVariation(variation, index + 1)).join("")}
                    </div>

                    ${product ? `
                        <label class="active-checkbox">
                            <input name="productActive" type="checkbox" ${currentProduct.active !== false ? "checked" : ""}>
                            <span>Produto ativo e disponível no catálogo</span>
                        </label>
                    ` : ""}

                    <div id="product-form-message" class="form-message" role="alert"></div>
                    <div class="form-actions">
                        <button class="secondary-button" type="button" data-action="close-form">Cancelar</button>
                        <button class="primary-button" type="submit">${product ? "Salvar alterações" : "Salvar produto"}</button>
                    </div>
                </form>
            </section>
        `;
    }

    function renderProductsList() {
        const list = root.querySelector("#products-list");
        if (!list) {
            return;
        }

        revokeListImages();

        if (products.length === 0) {
            const search = root.querySelector("#product-search").value.trim();
            list.innerHTML = `
                <div class="products-empty-state">
                    <span class="empty-icon" aria-hidden="true">◇</span>
                    <h2>${search ? "Nenhum produto encontrado" : "Seu catálogo começa aqui"}</h2>
                    <p>${search
                        ? "Tente outro nome, categoria ou código."
                        : "Cadastre o primeiro produto para começar a organizar seu catálogo."}</p>
                    ${search ? "" : '<button class="primary-button" type="button" data-action="create-product">Cadastrar produto</button>'}
                </div>
            `;
            return;
        }

        const rows = products.map((product) => {
            let image = '<span class="product-image-placeholder" aria-hidden="true">◇</span>';
            if (product.image instanceof Blob) {
                const imageUrl = URL.createObjectURL(product.image);
                listObjectUrls.push(imageUrl);
                image = `<img class="product-thumbnail" src="${imageUrl}" alt="">`;
            }

            const activeVariations = product.variations.filter((variation) => variation.active !== false);
            const variationCount = activeVariations.length;
            const variationNames = activeVariations.map((variation) => `• ${variation.name}`).join("\n")
                || "Nenhuma variação ativa";
            const variationPreview = `Variações:\n${variationNames}`;
            const statusClass = product.active ? "product-status-active" : "product-status-inactive";
            const statusText = product.active ? "Ativo" : "Inativo";
            const actionLabel = product.active ? "Desativar" : "Ativar";
            const escapedName = escapeHTML(product.name);

            return `
                <tr>
                    <td>
                        <div class="product-table-name">
                            ${image}
                            <span><strong>${escapedName}</strong><small>${escapeHTML(product.code)}</small></span>
                        </div>
                    </td>
                    <td>${escapeHTML(product.category)}</td>
                    <td>
                        <span
                            class="variation-preview"
                            title="${escapeHTML(variationPreview)}"
                            aria-label="${escapeHTML(variationPreview)}"
                            role="note"
                            tabindex="0"
                        >${variationCount} ${variationCount === 1 ? "variação" : "variações"}</span>
                    </td>
                    <td><span class="product-status ${statusClass}">${statusText}</span></td>
                    <td class="product-actions">
                        <button class="text-action" type="button" data-action="edit-product" data-id="${escapeHTML(product.id)}">Editar</button>
                        <button class="text-action ${product.active ? "text-action-danger" : ""}" type="button" data-action="toggle-product" data-id="${escapeHTML(product.id)}" data-active="${product.active ? "true" : "false"}">${actionLabel}</button>
                    </td>
                </tr>
            `;
        }).join("");

        list.innerHTML = `
            <div class="products-table-wrap">
                <table class="products-table">
                    <thead>
                        <tr><th>Produto</th><th>Categoria</th><th>Variações</th><th>Status</th><th><span class="visually-hidden">Ações</span></th></tr>
                    </thead>
                    <tbody>${rows}</tbody>
                </table>
            </div>
            <p class="products-count">${products.length} ${products.length === 1 ? "produto encontrado" : "produtos encontrados"}</p>
        `;
    }

    async function refreshProducts() {
        const search = root.querySelector("#product-search").value;
        const status = root.querySelector("#product-status").value;

        try {
            products = await window.ProductService.listProducts({ search, status });
            renderProductsList();
            return true;
        } catch (error) {
            root.querySelector("#products-list").innerHTML = `
                <div class="storage-error" role="alert">
                    <strong>Não foi possível carregar os produtos.</strong>
                    <span>${escapeHTML(error.message || "Erro desconhecido no armazenamento local.")}</span>
                </div>
            `;
            return false;
        }
    }

    function showForm(product) {
        const formContainer = root.querySelector("#product-form-container");
        formContainer.innerHTML = renderForm(product);
        formContainer.scrollIntoView({ behavior: "smooth", block: "start" });
        formContainer.querySelector('[name="productName"]').focus();
    }

    function closeForm() {
        root.querySelector("#product-form-container").innerHTML = "";
        if (previewObjectUrl) {
            URL.revokeObjectURL(previewObjectUrl);
            previewObjectUrl = undefined;
        }
    }

    function updateVariationRemoveButtons() {
        const variationCards = root.querySelectorAll(".variation-card");
        variationCards.forEach((card, index) => {
            const number = index + 1;
            card.querySelector("legend").textContent = `Variação ${number}`;
            const removeButton = card.querySelector('[data-action="remove-variation"]');
            removeButton.disabled = variationCards.length <= 1;
            removeButton.setAttribute("aria-label", `Remover variação ${number}`);
        });
    }

    function showListMessage(message, type) {
        const container = root.querySelector("#products-feedback");
        container.textContent = message;
        container.className = message ? `products-feedback products-feedback-${type}` : "products-feedback";
    }

    function readForm(form) {
        const variations = Array.from(form.querySelectorAll(".variation-card")).map((card) => ({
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

    async function handleSubmit(event) {
        event.preventDefault();
        const form = event.target;
        if (form.querySelectorAll(".variation-card").length === 0) {
            setFormMessage("Adicione e preencha pelo menos uma variação antes de salvar o produto.", "error");
            return;
        }

        if (!form.reportValidity()) {
            const invalidField = Array.from(form.querySelectorAll("input, select, textarea"))
                .find((field) => !field.checkValidity());
            const variationCard = invalidField && invalidField.closest(".variation-card");
            const label = invalidField && fieldLabels[invalidField.name]
                ? fieldLabels[invalidField.name]
                : "os campos obrigatórios";
            const variationNumber = variationCard
                ? Array.from(form.querySelectorAll(".variation-card")).indexOf(variationCard) + 1
                : 0;
            const message = variationNumber
                ? `Complete a variação ${variationNumber} antes de salvar. Confira o campo "${label}" e os demais campos marcados com *.`
                : `Confira o campo "${label}" e preencha um valor válido.`;
            setFormMessage(message, "error");
            if (invalidField) {
                invalidField.focus();
            }
            return;
        }

        const submitButton = form.querySelector('[type="submit"]');
        const originalButtonText = submitButton.textContent;
        submitButton.disabled = true;
        submitButton.textContent = "Salvando...";
        setFormMessage("", "");

        try {
            const savedProduct = await window.ProductService.saveProduct(readForm(form));

            root.querySelector("#product-search").value = "";
            root.querySelector("#product-status").value = savedProduct.active ? "active" : "inactive";
            const listUpdated = await refreshProducts();

            if (!listUpdated || !products.some((product) => product.id === savedProduct.id)) {
                form.querySelector('[name="productId"]').value = savedProduct.id;
                form.querySelectorAll(".variation-card").forEach((card, index) => {
                    card.querySelector('[name="variationId"]').value = savedProduct.variations[index].id;
                });
                root.querySelector("#product-form-title").textContent = "Editar produto";
                root.querySelector(".product-form-heading .eyebrow").textContent = "EDIÇÃO";
                submitButton.textContent = "Salvar alterações";
                setFormMessage("O produto foi salvo, mas não apareceu na lista. Seus dados continuam no formulário; tente atualizar a lista.", "error");
                return;
            }

            closeForm();
            showListMessage(`Produto "${savedProduct.name}" salvo com sucesso.`, "success");
            root.querySelector("#products-list").scrollIntoView({ behavior: "smooth", block: "nearest" });
        } catch (error) {
            setFormMessage(error.message || "Não foi possível salvar o produto.", "error");
        } finally {
            if (form.isConnected) {
                submitButton.disabled = false;
                if (submitButton.textContent === "Salvando...") {
                    submitButton.textContent = originalButtonText;
                }
            }
        }
    }

    async function handleImport(event) {
        const input = event.target;
        const importRoot = root;
        const file = input.files[0];
        if (!file) {
            return;
        }

        if (!file.name.toLocaleLowerCase("pt-BR").endsWith(".json")) {
            showListMessage("Selecione um arquivo com extensão .json.", "error");
            input.value = "";
            return;
        }

        const importButton = root.querySelector('[data-action="import-products"]');
        importButton.disabled = true;
        importButton.textContent = "Importando...";
        showListMessage("", "");

        try {
            const importedProducts = await window.ProductService.importProducts(await file.text());
            if (!importRoot.isConnected) {
                return;
            }
            root.querySelector("#product-search").value = "";
            root.querySelector("#product-status").value = "active";
            const listUpdated = await refreshProducts();
            const message = `${importedProducts.length} ${importedProducts.length === 1 ? "produto importado" : "produtos importados"} com sucesso.`;
            showListMessage(
                listUpdated
                    ? `${message}${importedProducts.some((product) => product.variations.some((variation) => variation.stock > 0)) ? " Os saldos iniciais também foram registrados no histórico do estoque." : ""}`
                    : `${message} Atualize a lista para visualizar os produtos.`,
                listUpdated ? "success" : "error"
            );
        } catch (error) {
            showListMessage(error.message || "Não foi possível importar o arquivo.", "error");
        } finally {
            importButton.disabled = false;
            importButton.textContent = "Importar JSON";
            input.value = "";
        }
    }

    async function handleAction(event) {
        const button = event.target.closest("[data-action]");
        if (!button || !root.contains(button)) {
            return;
        }

        const productId = button.dataset.id;

        try {
            if (button.dataset.action === "import-products") {
                root.querySelector("#product-import-input").click();
            } else if (button.dataset.action === "create-product") {
                showListMessage("", "");
                showForm(null);
            } else if (button.dataset.action === "close-form") {
                closeForm();
            } else if (button.dataset.action === "add-variation") {
                const variationList = root.querySelector("#variation-list");
                variationList.insertAdjacentHTML(
                    "beforeend",
                    renderVariation({}, variationList.querySelectorAll(".variation-card").length + 1)
                );
                updateVariationRemoveButtons();
                variationList.lastElementChild.querySelector('[name="variationName"]').focus();
            } else if (button.dataset.action === "remove-variation") {
                const variationList = root.querySelector("#variation-list");
                if (variationList.querySelectorAll(".variation-card").length <= 1) {
                    setFormMessage("O produto precisa ter pelo menos uma variação.", "error");
                    return;
                }
                button.closest(".variation-card").remove();
                updateVariationRemoveButtons();
            } else if (button.dataset.action === "edit-product") {
                const product = await window.ProductService.getProduct(productId);
                if (!product) {
                    throw new Error("O produto não foi encontrado. Atualize a lista e tente novamente.");
                }
                showListMessage("", "");
                showForm(product);
            } else if (button.dataset.action === "toggle-product") {
                const willActivate = button.dataset.active !== "true";
                const confirmation = willActivate
                    ? `Ativar "${button.closest("tr").querySelector(".product-table-name strong").textContent}"?`
                    : `Desativar "${button.closest("tr").querySelector(".product-table-name strong").textContent}"?`;

                if (!window.confirm(confirmation)) {
                    return;
                }

                await window.ProductService.setActive(productId, willActivate);
                showListMessage(willActivate ? "Produto ativado." : "Produto desativado.", "success");
                await refreshProducts();
            }
        } catch (error) {
            showListMessage(error.message || "A operação não pôde ser concluída.", "error");
        }
    }

    function bindEvents() {
        root.addEventListener("click", handleAction);
        root.addEventListener("submit", (event) => {
            if (event.target.id === "product-form") {
                handleSubmit(event);
            }
        });
        root.addEventListener("input", (event) => {
            if (event.target.id === "product-search") {
                refreshProducts();
            }
        });
        root.addEventListener("change", (event) => {
            if (event.target.id === "product-status") {
                refreshProducts();
            }

            if (event.target.id === "product-import-input") {
                handleImport(event);
            }

            if (event.target.name === "productImage") {
                const file = event.target.files[0];
                if (!file) {
                    return;
                }
                if (!file.type.startsWith("image/")) {
                    event.target.value = "";
                    setFormMessage("Selecione um arquivo de imagem válido.", "error");
                    return;
                }

                if (previewObjectUrl) {
                    URL.revokeObjectURL(previewObjectUrl);
                }
                previewObjectUrl = URL.createObjectURL(file);
                root.querySelector("#image-preview").innerHTML = `<img src="${previewObjectUrl}" alt="Prévia da imagem selecionada">`;
            }
        });
    }

    async function mount(container) {
        unmount();
        root = container;
        root.innerHTML = `
            <section class="page-heading">
                <div>
                    <p class="eyebrow">CATÁLOGO</p>
                    <h1>Produtos</h1>
                    <p class="page-description">Cadastre produtos e organize suas variações.</p>
                </div>
            </section>
            <div class="products-toolbar">
                <label class="products-search">
                    <span class="visually-hidden">Pesquisar produtos</span>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/></svg>
                    <input id="product-search" type="search" placeholder="Pesquisar por nome, categoria ou código">
                </label>
                <label class="products-filter">
                    <span class="visually-hidden">Filtrar por status</span>
                    <select id="product-status">
                        <option value="active">Produtos ativos</option>
                        <option value="inactive">Produtos inativos</option>
                        <option value="all">Todos os produtos</option>
                    </select>
                </label>
                <input id="product-import-input" type="file" accept=".json,application/json" hidden>
                <button class="secondary-button" type="button" data-action="import-products">Importar JSON</button>
                <button class="primary-button" type="button" data-action="create-product">+ Novo produto</button>
            </div>
            <details class="product-import-help">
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
            <div id="products-feedback" class="products-feedback" role="status"></div>
            <div id="product-form-container"></div>
            <section id="products-list" class="products-list" aria-label="Lista de produtos" aria-live="polite"></section>
            <footer class="page-footer">Os produtos desativados permanecem salvos no histórico da loja.</footer>
        `;

        bindEvents();
        await refreshProducts();
    }

    function unmount() {
        revokeListImages();
        if (previewObjectUrl) {
            URL.revokeObjectURL(previewObjectUrl);
            previewObjectUrl = undefined;
        }
        root = undefined;
    }

    return { mount, unmount };
})();
