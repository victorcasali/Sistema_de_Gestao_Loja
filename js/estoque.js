window.TelaEstoque = (() => {
    const historyPageSize = 20;
    const rotulosMovimentacao = {
        entry: "Entrada",
        exit: "Saída",
        loss: "Perda",
        adjustment: "Ajuste",
        sale: "Venda",
        saleReturn: "Estorno de venda"
    };

    let root;
    let overview;
    let historyPage = 1;

    function escaparHTML(value) {
        const element = document.createElement("span");
        element.textContent = String(value ?? "");
        return element.innerHTML;
    }

    function formatarQuantidade(value) {
        return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(Number(value));
    }

    function formatarData(value) {
        return new Intl.DateTimeFormat("pt-BR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        }).format(new Date(value));
    }

    function definirRetorno(message, type) {
        const feedback = root.querySelector("#retorno-estoque");
        feedback.textContent = message || "";
        const tipoRetorno = type === "error" ? "erro" : "sucesso";
        feedback.className = message ? `retorno-estoque retorno-estoque-${tipoRetorno}` : "retorno-estoque";
    }

    function montarEstrutura() {
        root.innerHTML = `
            <section class="cabecalho-pagina">
                <div>
                    <p class="rotulo-superior">ACOMPANHAMENTO</p>
                    <h1>Estoque</h1>
                    <p class="descricao-pagina">Registre movimentações e acompanhe os níveis de estoque.</p>
                </div>
            </section>

            <section class="resumo-estoque" aria-label="Resumo do estoque">
                <article class="cartao-resumo-estoque">
                    <span>Variações ativas</span>
                    <strong id="inventory-variation-count">0</strong>
                </article>
                <article class="cartao-resumo-estoque alerta-resumo-estoque">
                    <span>No mínimo ou abaixo</span>
                    <strong id="inventory-alert-count">0</strong>
                </article>
            </section>

            <section class="painel-alertas-estoque" aria-labelledby="inventory-alert-title">
                <div class="cabecalho-secao-estoque">
                    <div>
                        <h2 id="inventory-alert-title">Alertas de estoque</h2>
                        <p>Variações no estoque mínimo ou abaixo dele.</p>
                    </div>
                    <span class="total-alertas-estoque" id="total-alertas-estoque">0 alertas</span>
                </div>
                <div id="lista-alertas-estoque" aria-live="polite"></div>
            </section>

            <div class="disposicao-estoque">
                <section class="painel-estoque" aria-labelledby="movement-form-title">
                    <div class="cabecalho-secao-estoque">
                        <div>
                            <h2 id="movement-form-title">Registrar movimentação</h2>
                            <p>Escolha uma variação já cadastrada em Produtos.</p>
                        </div>
                    </div>
                    <p id="estoque-sem-produtos" class="estoque-sem-produtos" hidden>
                        Cadastre primeiro um produto ativo com pelo menos uma variação ativa.
                    </p>
                    <form id="inventory-form" novalidate>
                        <label class="campo-formulario">
                            <span>Produto <b aria-hidden="true">*</b></span>
                            <select id="inventory-product" name="productId" required>
                                <option value="">Selecione um produto</option>
                            </select>
                        </label>
                        <label class="campo-formulario">
                            <span>Variação <b aria-hidden="true">*</b></span>
                            <select id="inventory-variation" name="variationId" required disabled>
                                <option value="">Selecione uma variação</option>
                            </select>
                        </label>
                        <div class="saldo-atual-estoque" id="saldo-atual-estoque" aria-live="polite">
                            Selecione uma variação para ver o saldo atual.
                        </div>
                        <label class="campo-formulario">
                            <span>Tipo de movimentação <b aria-hidden="true">*</b></span>
                            <select id="inventory-type" name="type" required>
                                <option value="entry">Entrada de mercadoria</option>
                                <option value="exit">Saída</option>
                                <option value="loss">Perda</option>
                                <option value="adjustment">Ajuste de quantidade</option>
                            </select>
                        </label>
                        <label class="campo-formulario">
                            <span id="inventory-quantity-label">Quantidade de entrada <b aria-hidden="true">*</b></span>
                            <input id="inventory-quantity" name="quantity" type="number" min="0" step="any" placeholder="Informe a quantidade" required>
                            <small class="ajuda-campo" id="inventory-quantity-help"></small>
                        </label>
                        <label class="campo-formulario">
                            <span>Motivo <b aria-hidden="true">*</b></span>
                            <textarea name="reason" rows="3" maxlength="300" placeholder="Ex.: Reposição do fornecedor" required></textarea>
                        </label>
                        <div id="inventory-form-message" class="mensagem-formulario" role="alert"></div>
                        <button class="botao-principal botao-registrar-movimentacao" type="submit">Registrar movimentação</button>
                    </form>
                </section>

                <section class="painel-estoque painel-historico-estoque" aria-labelledby="movement-history-title">
                    <div class="cabecalho-secao-estoque cabecalho-historico-estoque">
                        <div>
                            <h2 id="movement-history-title">Histórico de movimentações</h2>
                            <p>Entradas, saídas, perdas, ajustes, vendas e estornos.</p>
                        </div>
                        <label class="filtro-historico-estoque">
                            <span class="visualmente-oculto">Filtrar histórico por tipo</span>
                            <select id="filtro-historico-estoque">
                                <option value="all">Todos os tipos</option>
                                <option value="entry">Entradas</option>
                                <option value="exit">Saídas</option>
                                <option value="loss">Perdas</option>
                                <option value="adjustment">Ajustes</option>
                                <option value="sale">Vendas</option>
                                <option value="saleReturn">Estornos de vendas</option>
                            </select>
                        </label>
                    </div>
                    <div id="historico-estoque" class="historico-estoque" aria-live="polite"></div>
                </section>
            </div>
            <div id="retorno-estoque" class="retorno-estoque" role="status"></div>
            <footer class="rodape-pagina">Cada movimentação fica vinculada aos IDs do produto e da variação.</footer>
        `;

        vincularEventos();
        atualizarTipoMovimentacao();
    }

    function exibirAlertas() {
        const list = root.querySelector("#lista-alertas-estoque");
        const alertCount = overview.alerts.length;
        const variationCount = overview.inventoryItems.filter((item) => (
            item.productActive && item.variationActive
        )).length;

        root.querySelector("#inventory-variation-count").textContent = String(variationCount);
        root.querySelector("#inventory-alert-count").textContent = String(alertCount);
        root.querySelector("#total-alertas-estoque").textContent = `${alertCount} ${alertCount === 1 ? "alerta" : "alertas"}`;

        if (alertCount === 0) {
            list.innerHTML = `
                <div class="alertas-estoque-vazios">
                    <span aria-hidden="true">✓</span>
                    <p>Nenhuma variação atingiu o estoque mínimo.</p>
                </div>
            `;
            return;
        }

        list.innerHTML = `
            <div class="lista-alertas-estoque">
                ${overview.alerts.map((item) => `
                    <article class="item-alerta-estoque ${item.belowMinimum ? "abaixo-do-minimo" : "no-minimo"}">
                        <span class="icone-alerta-estoque" aria-hidden="true">${item.belowMinimum ? "!" : "·"}</span>
                        <div class="texto-alerta-estoque">
                            <strong>${escaparHTML(item.productName)} <span>— ${escaparHTML(item.variationName)}</span></strong>
                            <small>${item.belowMinimum ? "Abaixo do mínimo" : "No estoque mínimo"} · Estoque ${formatarQuantidade(item.stock)} ${escaparHTML(item.unit)} · Mínimo ${formatarQuantidade(item.minimumStock)} ${escaparHTML(item.unit)}</small>
                        </div>
                    </article>
                `).join("")}
            </div>
        `;
    }

    function exibirHistorico() {
        const history = root.querySelector("#historico-estoque");
        const filter = root.querySelector("#filtro-historico-estoque").value;
        const movements = overview.history.filter((movement) => (
            filter === "all" || movement.type === filter
        ));

        if (movements.length === 0) {
            history.innerHTML = `
                <div class="historico-estoque-vazio">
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
            <div class="area-tabela-estoque">
                <table class="tabela-estoque">
                    <thead>
                        <tr><th>Data</th><th>Produto / variação</th><th>Tipo</th><th>Quantidade / saldo</th><th>Motivo</th></tr>
                    </thead>
                    <tbody>
                        ${visibleMovements.map((movement) => {
                            const tiposMovimentacao = {
                                entry: "entrada",
                                exit: "saida",
                                loss: "perda",
                                adjustment: "ajuste",
                                sale: "venda",
                                saleReturn: "entrada"
                            };
                            const typeClass = `tipo-movimentacao-${tiposMovimentacao[movement.type] || "outro"}`;
                            const quantity = movement.type === "adjustment"
                                ? `${formatarQuantidade(movement.previousQuantity)} → ${formatarQuantidade(movement.newQuantity)} ${escaparHTML(movement.unit)}`
                                : `${movement.type === "entry" || movement.type === "saleReturn" ? "+" : "−"}${formatarQuantidade(movement.quantity)} ${escaparHTML(movement.unit)}`;
                            return `
                                <tr>
                                    <td class="data-movimentacao">${escaparHTML(formatarData(movement.date))}</td>
                                    <td><strong>${escaparHTML(movement.productName)}</strong><small>${escaparHTML(movement.variationName)}</small></td>
                                    <td><span class="tipo-movimentacao ${typeClass}">${rotulosMovimentacao[movement.type] || "Movimentação"}</span></td>
                                    <td class="quantidade-movimentacao">${quantity}</td>
                                    <td class="motivo-movimentacao">${escaparHTML(movement.reason)}</td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>
            <div class="rodape-historico-estoque">
                <p class="contagem-historico-estoque">Mostrando ${startIndex + 1}-${endIndex} de ${movements.length} ${movements.length === 1 ? "movimentação" : "movimentações"}</p>
                <nav class="paginacao-estoque" aria-label="Paginação do histórico de movimentações">
                    <button class="botao-secundario" type="button" data-history-page="-1" ${historyPage <= 1 ? "disabled" : ""}>Anterior</button>
                    <span>Página ${historyPage} de ${pageCount}</span>
                    <button class="botao-secundario" type="button" data-history-page="1" ${historyPage >= pageCount ? "disabled" : ""}>Próxima</button>
                </nav>
            </div>
        `;
    }

    function preencherOpcoesProdutos(selectedProductId, selectedVariationId) {
        const productSelect = root.querySelector("#inventory-product");
        const variationSelect = root.querySelector("#inventory-variation");
        const activeProducts = overview.products;

        productSelect.innerHTML = `
            <option value="">Selecione um produto</option>
            ${activeProducts.map((product) => `
                <option value="${escaparHTML(product.id)}">${escaparHTML(product.name)} · ${escaparHTML(product.code)}</option>
            `).join("")}
        `;
        productSelect.disabled = activeProducts.length === 0;
        root.querySelector("#estoque-sem-produtos").hidden = activeProducts.length > 0;

        const hasProduct = activeProducts.some((product) => product.id === selectedProductId);
        productSelect.value = hasProduct ? selectedProductId : "";
        preencherOpcoesVariacoes(hasProduct ? selectedProductId : "", selectedVariationId);
    }

    function preencherOpcoesVariacoes(productId, selectedVariationId) {
        const variationSelect = root.querySelector("#inventory-variation");
        const product = overview.products.find((item) => item.id === productId);
        const variations = product
            ? product.variations.filter((variation) => variation.active !== false)
            : [];

        variationSelect.innerHTML = `
            <option value="">Selecione uma variação</option>
            ${variations.map((variation) => `
                <option value="${escaparHTML(variation.id)}">${escaparHTML(variation.name)} · ${formatarQuantidade(variation.stock)} ${escaparHTML(variation.unit)}</option>
            `).join("")}
        `;
        variationSelect.disabled = variations.length === 0;
        const hasVariation = variations.some((variation) => variation.id === selectedVariationId);
        variationSelect.value = hasVariation ? selectedVariationId : "";
        atualizarEstoqueAtual();
    }

    function atualizarEstoqueAtual() {
        const selectedVariationId = root.querySelector("#inventory-variation").value;
        const item = overview.inventoryItems.find((variation) => variation.variationId === selectedVariationId);
        const message = item
            ? `Saldo atual: ${formatarQuantidade(item.stock)} ${item.unit}`
            : "Selecione uma variação para ver o saldo atual.";
        root.querySelector("#saldo-atual-estoque").textContent = message;
    }

    function atualizarTipoMovimentacao() {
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

    async function atualizarVisaoGeral(selection) {
        const selected = selection || {};
        try {
            overview = await window.ServicoEstoque.obterVisaoGeral();
            exibirAlertas();
            exibirHistorico();
            preencherOpcoesProdutos(selected.productId, selected.variationId);
            return true;
        } catch (error) {
            root.querySelector("#lista-alertas-estoque").innerHTML = `
                <div class="erro-armazenamento" role="alert">${escaparHTML(error.message || "Não foi possível carregar o estoque.")}</div>
            `;
            root.querySelector("#historico-estoque").innerHTML = `
                <div class="erro-armazenamento" role="alert">Não foi possível consultar o histórico.</div>
            `;
            return false;
        }
    }

    async function enviarFormulario(event) {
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
            root.querySelector("#inventory-form-message").className = "mensagem-formulario mensagem-formulario-erro";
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
        root.querySelector("#inventory-form-message").className = "mensagem-formulario";

        try {
            const movement = await window.ServicoEstoque.registrarMovimentacao(input);
            form.elements.quantity.value = "";
            form.elements.reason.value = "";
            historyPage = 1;
            const refreshed = await atualizarVisaoGeral({ productId, variationId });
            definirRetorno(
                refreshed
                    ? `Movimentação registrada. Saldo atualizado: ${formatarQuantidade(movement.previousQuantity)} → ${formatarQuantidade(movement.newQuantity)}.`
                    : "Movimentação salva, mas não foi possível atualizar o resumo. Recarregue o módulo Estoque.",
                refreshed ? "success" : "error"
            );
        } catch (error) {
            const message = root.querySelector("#inventory-form-message");
            message.textContent = error.message || "Não foi possível registrar a movimentação.";
            message.className = "mensagem-formulario mensagem-formulario-erro";
        } finally {
            submitButton.disabled = false;
            submitButton.textContent = "Registrar movimentação";
        }
    }

    function vincularEventos() {
        root.addEventListener("click", (event) => {
            const pageButton = event.target.closest("[data-history-page]");
            if (pageButton && !pageButton.disabled) {
                historyPage += Number(pageButton.dataset.historyPage);
                exibirHistorico();
            }
        });
        root.addEventListener("submit", (event) => {
            if (event.target.id === "inventory-form") {
                enviarFormulario(event);
            }
        });
        root.addEventListener("change", (event) => {
            if (event.target.id === "inventory-product") {
                preencherOpcoesVariacoes(event.target.value, "");
            } else if (event.target.id === "inventory-variation") {
                atualizarEstoqueAtual();
            } else if (event.target.id === "inventory-type") {
                atualizarTipoMovimentacao();
            } else if (event.target.id === "filtro-historico-estoque") {
                historyPage = 1;
                exibirHistorico();
            }
        });
    }

    async function montar(container) {
        root = container;
        montarEstrutura();
        await atualizarVisaoGeral();
    }

    function desmontar() {
        root = undefined;
        overview = undefined;
        historyPage = 1;
    }

    return { montar, desmontar };
})();

