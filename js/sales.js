window.SalesUI = (() => {
    const pageSize = 10;
    const paymentLabels = {
        cash: "Dinheiro",
        pix: "Pix",
        debit: "Cartão de débito",
        credit: "Cartão de crédito",
        transfer: "Transferência",
        other: "Outro"
    };
    const channelLabels = {
        physical: "Loja física",
        whatsapp: "WhatsApp",
        instagram: "Instagram"
    };

    let root;
    let catalog = [];
    let sales = [];
    let currentPage = 1;
    let nextRowId = 0;

    function escapeHTML(value) {
        const element = document.createElement("span");
        element.textContent = String(value ?? "");
        return element.innerHTML;
    }

    function formatCurrency(value) {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL"
        }).format(Number(value) || 0);
    }

    function formatQuantity(value) {
        return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(Number(value));
    }

    function setFeedback(message, type) {
        const feedback = root.querySelector("#sales-feedback");
        feedback.textContent = message || "";
        feedback.className = message ? `sales-feedback sales-feedback-${type}` : "sales-feedback";
    }

    function renderShell() {
        root.innerHTML = `
            <section class="page-heading">
                <div>
                    <p class="eyebrow">ATENDIMENTO</p>
                    <h1>Vendas</h1>
                    <p class="page-description">Registre vendas e acompanhe os valores e o estoque.</p>
                </div>
            </section>

            <div class="sales-layout">
                <section class="sales-panel" aria-labelledby="sale-form-title">
                    <div class="sales-section-heading">
                        <div>
                            <h2 id="sale-form-title">Nova venda</h2>
                            <p>A data e a hora serão registradas ao confirmar.</p>
                        </div>
                    </div>
                    <p id="sales-no-products" class="sales-notice" hidden>
                        Cadastre primeiro um produto ativo com uma variação e estoque disponível.
                    </p>
                    <form id="sale-form" novalidate>
                        <div class="sales-meta-grid">
                            <label class="form-field">
                                <span>Cliente <small>(opcional)</small></span>
                                <input name="customer" type="text" maxlength="120" placeholder="Nome do cliente">
                            </label>
                            <label class="form-field">
                                <span>Forma de pagamento <b aria-hidden="true">*</b></span>
                                <select name="paymentMethod" required>
                                    <option value="">Selecione</option>
                                    <option value="cash">Dinheiro</option>
                                    <option value="pix">Pix</option>
                                    <option value="debit">Cartão de débito</option>
                                    <option value="credit">Cartão de crédito</option>
                                    <option value="transfer">Transferência</option>
                                    <option value="other">Outro</option>
                                </select>
                            </label>
                            <label class="form-field">
                                <span>Canal da venda <b aria-hidden="true">*</b></span>
                                <select name="channel" required>
                                    <option value="">Selecione</option>
                                    <option value="physical">Loja física</option>
                                    <option value="whatsapp">WhatsApp</option>
                                    <option value="instagram">Instagram</option>
                                </select>
                            </label>
                        </div>

                        <div class="sales-items-heading">
                            <div>
                                <h3>Produtos e variações</h3>
                                <p>O preço começa com o valor cadastrado e pode ser ajustado nesta venda.</p>
                            </div>
                            <button class="secondary-button" type="button" data-action="add-sale-item">+ Adicionar item</button>
                        </div>
                        <div id="sale-item-list" class="sale-item-list"></div>

                        <div class="sales-totals">
                            <label class="form-field sales-discount-field">
                                <span>Desconto sobre a venda (%) <b aria-hidden="true">*</b></span>
                                <input id="sale-discount-percent" name="discountPercent" type="number" min="0" max="100" step="0.01" value="0" required>
                            </label>
                            <div class="sales-total-row"><span>Subtotal</span><strong id="sale-subtotal">R$ 0,00</strong></div>
                            <div class="sales-total-row"><span>Desconto</span><strong id="sale-discount-amount">R$ 0,00</strong></div>
                            <div class="sales-total-row sales-grand-total"><span>Total</span><strong id="sale-total">R$ 0,00</strong></div>
                        </div>
                        <div id="sale-form-message" class="form-message" role="alert"></div>
                        <button class="primary-button sales-submit" type="submit">Confirmar venda</button>
                    </form>
                </section>

                <section class="sales-panel sales-history-panel" aria-labelledby="sales-history-title">
                    <div class="sales-section-heading">
                        <div>
                            <h2 id="sales-history-title">Vendas registradas</h2>
                            <p>As mais recentes aparecem primeiro.</p>
                        </div>
                        <span id="sales-history-total" class="sales-history-total">0 vendas</span>
                    </div>
                    <div id="sales-history" aria-live="polite"></div>
                </section>
            </div>
            <div id="sales-feedback" class="sales-feedback" role="status"></div>
            <footer class="page-footer">Cada venda é gravada junto com a baixa do estoque.</footer>
        `;

        bindEvents();
    }

    function productOptions(selectedProductId) {
        return `
            <option value="">Selecione um produto</option>
            ${catalog.map((product) => `
                <option value="${escapeHTML(product.id)}" ${product.id === selectedProductId ? "selected" : ""}>
                    ${escapeHTML(product.name)} · ${escapeHTML(product.code)}
                </option>
            `).join("")}
        `;
    }

    function fillVariationOptions(row, productId, selectedVariationId, resetValues) {
        const product = catalog.find((item) => item.id === productId);
        const select = row.querySelector('[data-field="variation"]');
        const variations = product ? product.variations : [];
        select.innerHTML = `
            <option value="">Selecione uma variação</option>
            ${variations.map((variation) => `
                <option value="${escapeHTML(variation.id)}" ${variation.id === selectedVariationId ? "selected" : ""}>
                    ${escapeHTML(variation.name)} · ${formatQuantity(variation.stock)} ${escapeHTML(variation.unit)}
                </option>
            `).join("")}
        `;
        select.disabled = variations.length === 0;
        const selected = variations.find((variation) => variation.id === selectedVariationId);
        select.value = selected ? selected.id : "";
        updateSelectedVariation(row, resetValues);
    }

    function updateSelectedVariation(row, resetValues) {
        const variationId = row.querySelector('[data-field="variation"]').value;
        const variation = catalog
            .flatMap((product) => product.variations)
            .find((item) => item.id === variationId);
        const quantity = row.querySelector('[data-field="quantity"]');
        const price = row.querySelector('[data-field="unit-price"]');
        const stock = row.querySelector(".sale-item-stock");

        if (!variation) {
            quantity.removeAttribute("max");
            stock.textContent = "Selecione uma variação para consultar o saldo.";
            if (resetValues) {
                quantity.value = "";
                price.value = "";
            }
            updateSummary();
            return;
        }

        quantity.max = String(variation.stock);
        stock.textContent = `Disponível: ${formatQuantity(variation.stock)} ${variation.unit}`;
        if (resetValues) {
            quantity.value = "1";
            price.value = Number(variation.salePrice).toFixed(2);
        }
        updateSummary();
    }

    function createItemRow() {
        const row = document.createElement("article");
        row.className = "sale-item-row";
        row.dataset.rowId = String(++nextRowId);
        row.innerHTML = `
            <div class="sale-item-row-heading">
                <strong>Item ${nextRowId}</strong>
                <button class="text-action text-action-danger" type="button" data-action="remove-sale-item" aria-label="Remover item ${nextRowId}">Remover</button>
            </div>
            <div class="sale-item-fields">
                <label class="form-field sale-product-field">
                    <span>Produto <b aria-hidden="true">*</b></span>
                    <select data-field="product" required ${catalog.length === 0 ? "disabled" : ""}>
                        ${productOptions("")}
                    </select>
                </label>
                <label class="form-field sale-variation-field">
                    <span>Variação <b aria-hidden="true">*</b></span>
                    <select data-field="variation" required disabled>
                        <option value="">Selecione uma variação</option>
                    </select>
                </label>
                <label class="form-field">
                    <span>Quantidade <b aria-hidden="true">*</b></span>
                    <input data-field="quantity" type="number" min="0.001" step="any" placeholder="0" required>
                </label>
                <label class="form-field">
                    <span>Preço unitário <b aria-hidden="true">*</b></span>
                    <input data-field="unit-price" type="number" min="0" step="0.01" placeholder="0,00" required>
                </label>
            </div>
            <div class="sale-item-stock" aria-live="polite">Selecione uma variação para consultar o saldo.</div>
            <div class="sale-item-line-total">Subtotal do item <strong>R$ 0,00</strong></div>
        `;
        root.querySelector("#sale-item-list").append(row);
        updateRemoveButtons();
        return row;
    }

    function updateRemoveButtons() {
        const rows = root.querySelectorAll(".sale-item-row");
        rows.forEach((row) => {
            const button = row.querySelector('[data-action="remove-sale-item"]');
            button.disabled = rows.length <= 1;
        });
    }

    function updateSummary() {
        if (!root) {
            return;
        }

        let subtotalCents = 0;
        root.querySelectorAll(".sale-item-row").forEach((row) => {
            const quantity = Number(row.querySelector('[data-field="quantity"]').value);
            const unitPrice = Number(row.querySelector('[data-field="unit-price"]').value);
            const lineCents = Number.isFinite(quantity) && quantity > 0 && Number.isFinite(unitPrice) && unitPrice >= 0
                ? Math.round(quantity * unitPrice * 100)
                : 0;
            subtotalCents += lineCents;
            row.querySelector(".sale-item-line-total strong").textContent = formatCurrency(lineCents / 100);
        });

        const input = root.querySelector("#sale-discount-percent");
        const rawPercent = Number(input.value);
        const discountPercent = Number.isFinite(rawPercent) && rawPercent >= 0
            ? Math.min(rawPercent, 100)
            : 0;
        const discountCents = Math.round(subtotalCents * discountPercent / 100);
        root.querySelector("#sale-subtotal").textContent = formatCurrency(subtotalCents / 100);
        root.querySelector("#sale-discount-amount").textContent = formatCurrency(discountCents / 100);
        root.querySelector("#sale-total").textContent = formatCurrency((subtotalCents - discountCents) / 100);
    }

    function renderSalesHistory() {
        const history = root.querySelector("#sales-history");
        const total = sales.length;
        const pageCount = Math.max(1, Math.ceil(total / pageSize));
        currentPage = Math.min(currentPage, pageCount);
        root.querySelector("#sales-history-total").textContent = `${total} ${total === 1 ? "venda" : "vendas"}`;

        if (total === 0) {
            history.innerHTML = `
                <div class="sales-history-empty">
                    <strong>Nenhuma venda registrada</strong>
                    <span>As vendas concluídas aparecerão aqui.</span>
                </div>
            `;
            return;
        }

        const start = (currentPage - 1) * pageSize;
        const pageSales = sales.slice(start, start + pageSize);
        history.innerHTML = `
            <div class="sales-table-wrap">
                <table class="sales-table">
                    <thead>
                        <tr><th>Data e hora</th><th>Cliente e itens</th><th>Pagamento / canal</th><th>Total</th></tr>
                    </thead>
                    <tbody>
                        ${pageSales.map((sale) => `
                            <tr>
                                <td class="sales-date">${escapeHTML(new Date(sale.date).toLocaleString("pt-BR"))}</td>
                                <td>
                                    <strong>${escapeHTML(sale.customer || "Cliente não informado")}</strong>
                                    <div class="sales-item-summary">
                                        ${sale.items.map((item) => `
                                            <span>${escapeHTML(item.productName)} — ${escapeHTML(item.variationName)} × ${formatQuantity(item.quantity)}</span>
                                        `).join("")}
                                    </div>
                                    <small>Subtotal ${formatCurrency(sale.subtotal)} · Desconto ${formatCurrency(sale.discountAmount)} (${formatQuantity(sale.discountPercent || 0)}%)</small>
                                </td>
                                <td>${escapeHTML(paymentLabels[sale.paymentMethod] || "Não informado")}<small>${escapeHTML(channelLabels[sale.channel] || "Canal não informado")}</small></td>
                                <td class="sales-total-cell">${formatCurrency(sale.total)}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
            <div class="sales-pagination">
                <button class="secondary-button" type="button" data-page-direction="-1" ${currentPage <= 1 ? "disabled" : ""}>Anterior</button>
                <span>Página ${currentPage} de ${pageCount} · ${total} vendas</span>
                <button class="secondary-button" type="button" data-page-direction="1" ${currentPage >= pageCount ? "disabled" : ""}>Próxima</button>
            </div>
        `;
    }

    async function refreshCatalog() {
        catalog = await window.SalesService.getCatalog();
        root.querySelector("#sales-no-products").hidden = catalog.length > 0;
        root.querySelector("#sale-form [type='submit']").disabled = catalog.length === 0;

        root.querySelectorAll(".sale-item-row").forEach((row) => {
            const productId = row.querySelector('[data-field="product"]').value;
            const variationId = row.querySelector('[data-field="variation"]').value;
            const productSelect = row.querySelector('[data-field="product"]');
            productSelect.innerHTML = productOptions(productId);
            productSelect.disabled = catalog.length === 0;
            productSelect.value = catalog.some((product) => product.id === productId) ? productId : "";
            fillVariationOptions(row, productSelect.value, variationId, false);
        });
        return true;
    }

    async function refreshSales() {
        try {
            sales = await window.SalesService.listSales();
            renderSalesHistory();
            return true;
        } catch (error) {
            root.querySelector("#sales-history").innerHTML = `
                <div class="storage-error" role="alert">
                    Não foi possível carregar as vendas: ${escapeHTML(error.message || "erro desconhecido.")}
                </div>
            `;
            return false;
        }
    }

    async function handleSubmit(event) {
        event.preventDefault();
        const form = event.target;
        const formRoot = root;
        if (!form.reportValidity()) {
            const invalidField = Array.from(form.querySelectorAll("input, select"))
                .find((field) => !field.checkValidity());
            let message = "Confira os campos da venda e preencha valores válidos.";
            if (invalidField && invalidField.dataset.field === "quantity" && invalidField.validity.rangeOverflow) {
                const row = invalidField.closest(".sale-item-row");
                const variationId = row.querySelector('[data-field="variation"]').value;
                const variation = catalog
                    .flatMap((product) => product.variations)
                    .find((item) => item.id === variationId);
                message = variation
                    ? `A quantidade não pode superar o estoque disponível (${formatQuantity(variation.stock)} ${variation.unit}).`
                    : "A quantidade não pode superar o estoque disponível.";
            }
            root.querySelector("#sale-form-message").textContent = message;
            root.querySelector("#sale-form-message").className = "form-message form-message-error";
            if (invalidField) {
                invalidField.focus();
            }
            return;
        }

        const items = Array.from(root.querySelectorAll(".sale-item-row")).map((row) => ({
            productId: row.querySelector('[data-field="product"]').value,
            variationId: row.querySelector('[data-field="variation"]').value,
            quantity: row.querySelector('[data-field="quantity"]').value,
            unitPrice: row.querySelector('[data-field="unit-price"]').value
        }));
        const input = {
            customer: form.elements.customer.value,
            paymentMethod: form.elements.paymentMethod.value,
            channel: form.elements.channel.value,
            discountPercent: form.elements.discountPercent.value,
            items
        };
        const submitButton = form.querySelector('[type="submit"]');
        submitButton.disabled = true;
        submitButton.textContent = "Registrando venda...";
        root.querySelector("#sale-form-message").textContent = "";
        root.querySelector("#sale-form-message").className = "form-message";

        let result;
        try {
            result = await window.SalesService.createSale(input);
        } catch (error) {
            if (!formRoot.isConnected) {
                return;
            }
            const message = root.querySelector("#sale-form-message");
            message.textContent = error.message || "Não foi possível registrar a venda.";
            message.className = "form-message form-message-error";
            submitButton.disabled = false;
            submitButton.textContent = "Confirmar venda";
            return;
        }

        if (!formRoot.isConnected) {
            return;
        }

        form.reset();
        root.querySelector("#sale-item-list").innerHTML = "";
        nextRowId = 0;
        createItemRow();
        updateSummary();
        currentPage = 1;
        const catalogUpdated = await refreshCatalog();
        const historyUpdated = await refreshSales();
        setFeedback(
            catalogUpdated && historyUpdated
                ? `Venda registrada. Total: ${formatCurrency(result.sale.total)}. O estoque foi atualizado.`
                : "Venda registrada e estoque atualizado, mas não foi possível atualizar todos os dados da tela. Reabra Vendas para conferir.",
            catalogUpdated && historyUpdated ? "success" : "error"
        );
        submitButton.disabled = catalog.length === 0;
        submitButton.textContent = "Confirmar venda";
    }

    function bindEvents() {
        root.addEventListener("submit", (event) => {
            if (event.target.id === "sale-form") {
                handleSubmit(event);
            }
        });
        root.addEventListener("click", (event) => {
            const action = event.target.closest("[data-action]");
            if (action && action.dataset.action === "add-sale-item") {
                createItemRow();
                return;
            }
            if (action && action.dataset.action === "remove-sale-item") {
                if (root.querySelectorAll(".sale-item-row").length > 1) {
                    action.closest(".sale-item-row").remove();
                    updateRemoveButtons();
                    updateSummary();
                }
                return;
            }

            const pageButton = event.target.closest("[data-page-direction]");
            if (pageButton && !pageButton.disabled) {
                currentPage += Number(pageButton.dataset.pageDirection);
                renderSalesHistory();
            }
        });
        root.addEventListener("change", (event) => {
            const row = event.target.closest(".sale-item-row");
            if (row && event.target.dataset.field === "product") {
                fillVariationOptions(row, event.target.value, "", true);
            } else if (row && event.target.dataset.field === "variation") {
                updateSelectedVariation(row, true);
            } else if (event.target.id === "sale-discount-percent") {
                updateSummary();
            }
        });
        root.addEventListener("input", (event) => {
            if (event.target.matches('[data-field="quantity"], [data-field="unit-price"], #sale-discount-percent')) {
                updateSummary();
            }
        });
    }

    async function mount(container) {
        unmount();
        root = container;
        renderShell();
        createItemRow();

        try {
            await refreshCatalog();
            await refreshSales();
        } catch (error) {
            root.querySelector("#sales-history").innerHTML = `
                <div class="storage-error" role="alert">
                    Não foi possível abrir Vendas: ${escapeHTML(error.message || "erro desconhecido.")}
                </div>
            `;
        }
    }

    function unmount() {
        root = undefined;
        catalog = [];
        sales = [];
        currentPage = 1;
        nextRowId = 0;
    }

    return { mount, unmount };
})();
