window.InventoryUI = (() => {
    const historyPageSize = 20;
    const movementLabels = {
        entry: "Entrada",
        exit: "Saída",
        loss: "Perda",
        adjustment: "Ajuste",
        sale: "Venda"
    };

    let root;
    let overview;
    let historyPage = 1;

    function escapeHTML(value) {
        const element = document.createElement("span");
        element.textContent = String(value ?? "");
        return element.innerHTML;
    }

    function formatQuantity(value) {
        return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(Number(value));
    }

    function formatDate(value) {
        return new Intl.DateTimeFormat("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }).format(new Date(value));
    }

    function setFeedback(message, type) {
        const feedback = root.querySelector("#inventory-feedback");
        feedback.textContent = message || "";
        feedback.className = message ? `inventory-feedback inventory-feedback-${type}` : "inventory-feedback";
    }

    function renderShell() {
        root.innerHTML = `
            <section class="page-heading">
                <div>
                    <p class="eyebrow">ACOMPANHAMENTO</p>
                    <h1>Estoque</h1>
                    <p class="page-description">Registre movimentações e acompanhe os níveis de estoque.</p>
                </div>
            </section>

            <section class="inventory-summary" aria-label="Resumo do estoque">
                <article class="inventory-summary-card">
                    <span>Variações ativas</span>
                    <strong id="inventory-variation-count">0</strong>
                </article>
                <article class="inventory-summary-card inventory-summary-alert">
                    <span>No mínimo ou abaixo</span>
                    <strong id="inventory-alert-count">0</strong>
                </article>
            </section>

            <section class="inventory-alert-panel" aria-labelledby="inventory-alert-title">
                <div class="inventory-section-heading">
                    <div>
                        <h2 id="inventory-alert-title">Alertas de estoque</h2>
                        <p>Variações no estoque mínimo ou abaixo dele.</p>
                    </div>
                    <span class="inventory-alert-total" id="inventory-alert-total">0 alertas</span>
                </div>
                <div id="inventory-alert-list" aria-live="polite"></div>
            </section>

            <div class="inventory-layout">
                <section class="inventory-panel" aria-labelledby="movement-form-title">
                    <div class="inventory-section-heading">
                        <div>
                            <h2 id="movement-form-title">Registrar movimentação</h2>
                            <p>Escolha uma variação já cadastrada em Produtos.</p>
                        </div>
                    </div>
                    <p id="inventory-no-products" class="inventory-no-products" hidden>
                        Cadastre primeiro um produto ativo com pelo menos uma variação ativa.
                    </p>
                    <form id="inventory-form" novalidate>
                        <label class="form-field">
                            <span>Produto <b aria-hidden="true">*</b></span>
                            <select id="inventory-product" name="productId" required>
                                <option value="">Selecione um produto</option>
                            </select>
                        </label>
                        <label class="form-field">
                            <span>Variação <b aria-hidden="true">*</b></span>
                            <select id="inventory-variation" name="variationId" required disabled>
                                <option value="">Selecione uma variação</option>
                            </select>
                        </label>
                        <div class="inventory-current-stock" id="inventory-current-stock" aria-live="polite">
                            Selecione uma variação para ver o saldo atual.
                        </div>
                        <label class="form-field">
                            <span>Tipo de movimentação <b aria-hidden="true">*</b></span>
                            <select id="inventory-type" name="type" required>
                                <option value="entry">Entrada de mercadoria</option>
                                <option value="exit">Saída</option>
                                <option value="loss">Perda</option>
                                <option value="adjustment">Ajuste de quantidade</option>
                            </select>
                        </label>
                        <label class="form-field">
                            <span id="inventory-quantity-label">Quantidade de entrada <b aria-hidden="true">*</b></span>
                            <input id="inventory-quantity" name="quantity" type="number" min="0" step="any" placeholder="Informe a quantidade" required>
                            <small class="field-help" id="inventory-quantity-help"></small>
                        </label>
                        <label class="form-field">
                            <span>Motivo <b aria-hidden="true">*</b></span>
                            <textarea name="reason" rows="3" maxlength="300" placeholder="Ex.: Reposição do fornecedor" required></textarea>
                        </label>
                        <div id="inventory-form-message" class="form-message" role="alert"></div>
                        <button class="primary-button inventory-submit" type="submit">Registrar movimentação</button>
                    </form>
                </section>

                <section class="inventory-panel inventory-history-panel" aria-labelledby="movement-history-title">
                    <div class="inventory-section-heading inventory-history-heading">
                        <div>
                            <h2 id="movement-history-title">Histórico de movimentações</h2>
                            <p>Entradas, saídas, perdas, ajustes e vendas futuras.</p>
                        </div>
                        <label class="inventory-history-filter">
                            <span class="visually-hidden">Filtrar histórico por tipo</span>
                            <select id="inventory-history-filter">
                                <option value="all">Todos os tipos</option>
                                <option value="entry">Entradas</option>
                                <option value="exit">Saídas</option>
                                <option value="loss">Perdas</option>
                                <option value="adjustment">Ajustes</option>
                                <option value="sale">Vendas</option>
                            </select>
                        </label>
                    </div>
                    <div id="inventory-history" class="inventory-history" aria-live="polite"></div>
                </section>
            </div>
            <div id="inventory-feedback" class="inventory-feedback" role="status"></div>
            <footer class="page-footer">Cada movimentação fica vinculada aos IDs do produto e da variação.</footer>
        `;

        bindEvents();
        updateMovementType();
    }

    function renderAlerts() {
        const list = root.querySelector("#inventory-alert-list");
        const alertCount = overview.alerts.length;
        const variationCount = overview.inventoryItems.filter((item) => (
            item.productActive && item.variationActive
        )).length;

        root.querySelector("#inventory-variation-count").textContent = String(variationCount);
        root.querySelector("#inventory-alert-count").textContent = String(alertCount);
        root.querySelector("#inventory-alert-total").textContent = `${alertCount} ${alertCount === 1 ? "alerta" : "alertas"}`;

        if (alertCount === 0) {
            list.innerHTML = `
                <div class="inventory-alert-empty">
                    <span aria-hidden="true">✓</span>
                    <p>Nenhuma variação atingiu o estoque mínimo.</p>
                </div>
            `;
            return;
        }

        list.innerHTML = `
            <div class="inventory-alert-list">
                ${overview.alerts.map((item) => `
                    <article class="inventory-alert-item ${item.belowMinimum ? "is-below-minimum" : "is-at-minimum"}">
                        <span class="inventory-alert-icon" aria-hidden="true">${item.belowMinimum ? "!" : "·"}</span>
                        <div class="inventory-alert-copy">
                            <strong>${escapeHTML(item.productName)} <span>— ${escapeHTML(item.variationName)}</span></strong>
                            <small>${item.belowMinimum ? "Abaixo do mínimo" : "No estoque mínimo"} · Estoque ${formatQuantity(item.stock)} ${escapeHTML(item.unit)} · Mínimo ${formatQuantity(item.minimumStock)} ${escapeHTML(item.unit)}</small>
                        </div>
                    </article>
                `).join("")}
            </div>
        `;
    }

    function renderHistory() {
        const history = root.querySelector("#inventory-history");
        const filter = root.querySelector("#inventory-history-filter").value;
        const movements = overview.history.filter((movement) => (
            filter === "all" || movement.type === filter
        ));

        if (movements.length === 0) {
            history.innerHTML = `
                <div class="inventory-history-empty">
                    <strong>${overview.history.length === 0 ? "Ainda não há movimentações" : "Nenhuma movimentação deste tipo"}</strong>
                    <span>${overview.history.length === 0
                        ? "As entradas, saídas e ajustes registrados aparecerão aqui."
                        : "Escolha outro filtro para consultar o histórico."}</span>
                </div>
            `;
            return;
        }

        const pageCount = Math.ceil(movements.length / historyPageSize);
        historyPage = Math.min(historyPage, pageCount);
        const startIndex = (historyPage - 1) * historyPageSize;
        const visibleMovements = movements.slice(startIndex, startIndex + historyPageSize);
        const endIndex = startIndex + visibleMovements.length;

        history.innerHTML = `
            <div class="inventory-table-wrap">
                <table class="inventory-table">
                    <thead>
                        <tr><th>Data</th><th>Produto / variação</th><th>Tipo</th><th>Quantidade / saldo</th><th>Motivo</th></tr>
                    </thead>
                    <tbody>
                        ${visibleMovements.map((movement) => {
                            const typeClass = `movement-type-${movement.type}`;
                            const quantity = movement.type === "adjustment"
                                ? `${formatQuantity(movement.previousQuantity)} → ${formatQuantity(movement.newQuantity)} ${escapeHTML(movement.unit)}`
                                : `${movement.type === "entry" ? "+" : "−"}${formatQuantity(movement.quantity)} ${escapeHTML(movement.unit)}`;
                            return `
                                <tr>
                                    <td class="movement-date">${escapeHTML(formatDate(movement.date))}</td>
                                    <td><strong>${escapeHTML(movement.productName)}</strong><small>${escapeHTML(movement.variationName)}</small></td>
                                    <td><span class="movement-type ${typeClass}">${movementLabels[movement.type] || "Movimentação"}</span></td>
                                    <td class="movement-quantity">${quantity}</td>
                                    <td class="movement-reason">${escapeHTML(movement.reason)}</td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>
            <div class="inventory-history-footer">
                <p class="inventory-history-count">Mostrando ${startIndex + 1}-${endIndex} de ${movements.length} ${movements.length === 1 ? "movimentação" : "movimentações"}</p>
                <nav class="inventory-pagination" aria-label="Paginação do histórico de movimentações">
                    <button class="secondary-button" type="button" data-history-page="-1" ${historyPage <= 1 ? "disabled" : ""}>Anterior</button>
                    <span>Página ${historyPage} de ${pageCount}</span>
                    <button class="secondary-button" type="button" data-history-page="1" ${historyPage >= pageCount ? "disabled" : ""}>Próxima</button>
                </nav>
            </div>
        `;
    }

    function fillProductOptions(selectedProductId, selectedVariationId) {
        const productSelect = root.querySelector("#inventory-product");
        const variationSelect = root.querySelector("#inventory-variation");
        const activeProducts = overview.products;

        productSelect.innerHTML = `
            <option value="">Selecione um produto</option>
            ${activeProducts.map((product) => `
                <option value="${escapeHTML(product.id)}">${escapeHTML(product.name)} · ${escapeHTML(product.code)}</option>
            `).join("")}
        `;
        productSelect.disabled = activeProducts.length === 0;
        root.querySelector("#inventory-no-products").hidden = activeProducts.length > 0;

        const hasProduct = activeProducts.some((product) => product.id === selectedProductId);
        productSelect.value = hasProduct ? selectedProductId : "";
        fillVariationOptions(hasProduct ? selectedProductId : "", selectedVariationId);
    }

    function fillVariationOptions(productId, selectedVariationId) {
        const variationSelect = root.querySelector("#inventory-variation");
        const product = overview.products.find((item) => item.id === productId);
        const variations = product
            ? product.variations.filter((variation) => variation.active !== false)
            : [];

        variationSelect.innerHTML = `
            <option value="">Selecione uma variação</option>
            ${variations.map((variation) => `
                <option value="${escapeHTML(variation.id)}">${escapeHTML(variation.name)} · ${formatQuantity(variation.stock)} ${escapeHTML(variation.unit)}</option>
            `).join("")}
        `;
        variationSelect.disabled = variations.length === 0;
        const hasVariation = variations.some((variation) => variation.id === selectedVariationId);
        variationSelect.value = hasVariation ? selectedVariationId : "";
        updateCurrentStock();
    }

    function updateCurrentStock() {
        const selectedVariationId = root.querySelector("#inventory-variation").value;
        const item = overview.inventoryItems.find((variation) => variation.variationId === selectedVariationId);
        const message = item
            ? `Saldo atual: ${formatQuantity(item.stock)} ${item.unit}`
            : "Selecione uma variação para ver o saldo atual.";
        root.querySelector("#inventory-current-stock").textContent = message;
    }

    function updateMovementType() {
        const type = root.querySelector("#inventory-type").value;
        const label = root.querySelector("#inventory-quantity-label");
        const help = root.querySelector("#inventory-quantity-help");
        const quantity = root.querySelector("#inventory-quantity");

        if (type === "adjustment") {
            label.innerHTML = 'Nova quantidade contada <b aria-hidden="true">*</b>';
            help.textContent = "Informe o saldo final contado; o histórico registrará o saldo anterior e o novo.";
            quantity.placeholder = "Informe o saldo contado";
        } else {
            const labels = {
                entry: "Quantidade de entrada",
                exit: "Quantidade de saída",
                loss: "Quantidade perdida"
            };
            const helpText = {
                entry: "A quantidade será somada ao saldo atual.",
                exit: "A saída será recusada se não houver saldo suficiente.",
                loss: "A perda será recusada se não houver saldo suficiente."
            };
            label.innerHTML = `${labels[type]} <b aria-hidden="true">*</b>`;
            help.textContent = helpText[type];
            quantity.placeholder = "Informe a quantidade";
        }
    }

    async function refreshOverview(selection) {
        const selected = selection || {};
        try {
            overview = await window.InventoryService.getOverview();
            renderAlerts();
            renderHistory();
            fillProductOptions(selected.productId, selected.variationId);
            return true;
        } catch (error) {
            root.querySelector("#inventory-alert-list").innerHTML = `
                <div class="storage-error" role="alert">${escapeHTML(error.message || "Não foi possível carregar o estoque.")}</div>
            `;
            root.querySelector("#inventory-history").innerHTML = `
                <div class="storage-error" role="alert">Não foi possível consultar o histórico.</div>
            `;
            return false;
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();
        const form = event.target;
        if (!form.reportValidity()) {
            const invalidField = Array.from(form.querySelectorAll("input, select, textarea"))
                .find((field) => !field.checkValidity());
            const labels = {
                productId: "produto",
                variationId: "variação",
                type: "tipo de movimentação",
                quantity: "quantidade",
                reason: "motivo"
            };
            const label = invalidField && labels[invalidField.name]
                ? labels[invalidField.name]
                : "os campos obrigatórios";
            root.querySelector("#inventory-form-message").textContent = `Preencha corretamente o campo ${label}.`;
            root.querySelector("#inventory-form-message").className = "form-message form-message-error";
            if (invalidField) {
                invalidField.focus();
            }
            return;
        }

        const submitButton = form.querySelector('[type="submit"]');
        const productId = form.elements.productId.value;
        const variationId = form.elements.variationId.value;
        const input = {
            productId,
            variationId,
            type: form.elements.type.value,
            quantity: form.elements.quantity.value,
            reason: form.elements.reason.value
        };
        submitButton.disabled = true;
        submitButton.textContent = "Registrando...";
        root.querySelector("#inventory-form-message").textContent = "";
        root.querySelector("#inventory-form-message").className = "form-message";

        try {
            const movement = await window.InventoryService.registerMovement(input);
            form.elements.quantity.value = "";
            form.elements.reason.value = "";
            historyPage = 1;
            const refreshed = await refreshOverview({ productId, variationId });
            setFeedback(
                refreshed
                    ? `Movimentação registrada. Saldo atualizado: ${formatQuantity(movement.previousQuantity)} → ${formatQuantity(movement.newQuantity)}.`
                    : "Movimentação salva, mas não foi possível atualizar o resumo. Recarregue o módulo Estoque.",
                refreshed ? "success" : "error"
            );
        } catch (error) {
            const message = root.querySelector("#inventory-form-message");
            message.textContent = error.message || "Não foi possível registrar a movimentação.";
            message.className = "form-message form-message-error";
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Registrar movimentação";
        }
    }

    function bindEvents() {
        root.addEventListener("click", (event) => {
            const pageButton = event.target.closest("[data-history-page]");
            if (pageButton && !pageButton.disabled) {
                historyPage += Number(pageButton.dataset.historyPage);
                renderHistory();
            }
        });
        root.addEventListener("submit", (event) => {
            if (event.target.id === "inventory-form") {
                handleSubmit(event);
            }
        });
        root.addEventListener("change", (event) => {
            if (event.target.id === "inventory-product") {
                fillVariationOptions(event.target.value, "");
            } else if (event.target.id === "inventory-variation") {
                updateCurrentStock();
            } else if (event.target.id === "inventory-type") {
                updateMovementType();
            } else if (event.target.id === "inventory-history-filter") {
                historyPage = 1;
                renderHistory();
            }
        });
    }

    async function mount(container) {
        root = container;
        renderShell();
        await refreshOverview();
    }

    function unmount() {
        root = undefined;
        overview = undefined;
        historyPage = 1;
    }

    return { mount, unmount };
})();
