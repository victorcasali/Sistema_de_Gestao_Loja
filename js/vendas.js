window.TelaVendas = (() => {
    const pageSize = 10;
    const rotulosFormasPagamento = {
        cash: "Dinheiro",
        pix: "Pix",
        debit: "Cartão de débito",
        credit: "Cartão de crédito",
        transfer: "Transferência",
        other: "Outro"
    };
    const rotulosCanaisVenda = {
        physical: "Loja física",
        whatsapp: "WhatsApp",
        instagram: "Instagram",
        barracao: "Barracão"
    };

    let root;
    let catalog = [];
    let sales = [];
    let currentPage = 1;
    let nextRowId = 0;
    let timerRetorno;

    function escaparHTML(value) {
        const element = document.createElement("span");
        element.textContent = String(value ?? "");
        return element.innerHTML;
    }

    function formatarMoeda(value) {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL"
        }).format(Number(value) || 0);
    }

    function formatarQuantidade(value) {
        return new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 3 }).format(Number(value));
    }

    function definirRetorno(message, type) {
        const feedback = root.querySelector("#retorno-vendas");
        window.clearTimeout(timerRetorno);
        feedback.textContent = message || "";
        const tipoRetorno = type === "error" ? "erro" : "sucesso";
        feedback.className = message ? `retorno-vendas retorno-vendas-${tipoRetorno}` : "retorno-vendas";
        if (message && type !== "error") {
            timerRetorno = window.setTimeout(() => {
                if (root && root.isConnected) {
                    feedback.textContent = "";
                    feedback.className = "retorno-vendas";
                }
            }, 5500);
        }
    }

    function montarEstrutura() {
        root.innerHTML = `
            <section class="cabecalho-pagina">
                <div>
                    <p class="rotulo-superior">ATENDIMENTO</p>
                    <h1>Vendas</h1>
                    <p class="descricao-pagina">Registre vendas e acompanhe os valores e o estoque.</p>
                </div>
            </section>

            <div class="disposicao-vendas">
                <section class="painel-vendas" aria-labelledby="sale-form-title">
                    <div class="cabecalho-secao-vendas">
                        <div>
                            <h2 id="sale-form-title">Nova venda</h2>
                            <p>A data e a hora serão registradas ao confirmar.</p>
                        </div>
                    </div>
                    <p id="sales-no-products" class="aviso-vendas" hidden>
                        Cadastre primeiro um produto ativo com uma variação e estoque disponível.
                    </p>
                    <form id="sale-form" novalidate>
                        <div class="grade-metadados-venda">
                            <label class="campo-formulario">
                                <span>Cliente <small>(opcional)</small></span>
                                <input name="customer" type="text" maxlength="120" placeholder="Nome do cliente">
                            </label>
                            <label class="campo-formulario">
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
                            <label class="campo-formulario">
                                <span>Canal da venda <small>(opcional)</small></span>
                                <select name="channel">
                                    <option value="">Sem canal</option>
                                    <option value="physical">Loja física</option>
                                    <option value="whatsapp">WhatsApp</option>
                                    <option value="instagram">Instagram</option>
                                    <option value="barracao">Barracão</option>
                                </select>
                            </label>
                        </div>
                        <fieldset class="selecao-funcionario-venda">
                            <legend>Vendedor responsável <b aria-hidden="true">*</b></legend>
                            <div class="opcoes-funcionario-venda">
                                <label class="opcao-funcionario-venda">
                                    <input type="radio" name="employee" value="Indiara" required>
                                    <span>Indiara</span>
                                </label>
                                <label class="opcao-funcionario-venda">
                                    <input type="radio" name="employee" value="Pamela" required>
                                    <span>Pamela</span>
                                </label>
                                <label class="opcao-funcionario-venda">
                                    <input type="radio" name="employee" value="NegoDom" required>
                                    <span>NegoDom</span>
                                </label>
                            </div>
                        </fieldset>

                        <div class="cabecalho-itens-venda">
                            <div>
                                <h3>Produtos e variações</h3>
                                <p>O preço começa com o valor cadastrado e pode ser ajustado nesta venda.</p>
                            </div>
                            <button class="botao-secundario" type="button" data-action="add-sale-item">+ Adicionar item</button>
                        </div>
                        <div id="lista-itens-venda" class="lista-itens-venda"></div>

                        <div class="totais-venda">
                            <label class="campo-formulario campo-desconto-venda">
                                <span>Desconto sobre a venda (%) <b aria-hidden="true">*</b></span>
                                <input id="sale-discount-percent" name="discountPercent" type="number" min="0" max="100" step="0.01" value="0" required>
                            </label>
                            <div class="linha-total-venda"><span>Subtotal</span><strong id="sale-subtotal">R$ 0,00</strong></div>
                            <div class="linha-total-venda"><span>Desconto</span><strong id="sale-discount-amount">R$ 0,00</strong></div>
                            <div class="linha-total-venda total-geral-venda"><span>Total</span><strong id="sale-total">R$ 0,00</strong></div>
                        </div>
                        <div id="sale-form-message" class="mensagem-formulario" role="alert"></div>
                        <button class="botao-principal botao-confirmar-venda" type="submit">Confirmar venda</button>
                    </form>
                </section>

                <section class="painel-vendas painel-historico-vendas" aria-labelledby="sales-history-title">
                    <div class="cabecalho-secao-vendas">
                        <div>
                            <h2 id="sales-history-title">Vendas registradas</h2>
                            <p>As mais recentes aparecem primeiro.</p>
                        </div>
                        <span id="total-historico-vendas" class="total-historico-vendas">0 vendas</span>
                    </div>
                    <div id="sales-history" aria-live="polite"></div>
                </section>
            </div>
            <div id="retorno-vendas" class="retorno-vendas" role="status"></div>
            <footer class="rodape-pagina">Cada venda é gravada junto com a baixa do estoque.</footer>
        `;

        vincularEventos();
    }

    function opcoesProdutos(selectedProductId) {
        return `
            <option value="">Selecione um produto</option>
            ${catalog.map((product) => `
                <option value="${escaparHTML(product.id)}" ${product.id === selectedProductId ? "selected" : ""}>
                    ${escaparHTML(product.name)} · ${escaparHTML(product.code)}
                </option>
            `).join("")}
        `;
    }

    function preencherOpcoesVariacoes(row, productId, selectedVariationId, resetValues) {
        const product = catalog.find((item) => item.id === productId);
        const select = row.querySelector('[data-field="variation"]');
        const variations = product ? product.variations : [];
        select.innerHTML = `
            <option value="">Selecione uma variação</option>
            ${variations.map((variation) => `
                <option value="${escaparHTML(variation.id)}" ${variation.id === selectedVariationId ? "selected" : ""}>
                    ${escaparHTML(variation.name)} · ${formatarQuantidade(variation.stock)} ${escaparHTML(variation.unit)}
                </option>
            `).join("")}
        `;
        select.disabled = variations.length === 0;
        const selected = variations.find((variation) => variation.id === selectedVariationId);
        select.value = selected ? selected.id : "";
        atualizarVariacaoSelecionada(row, resetValues);
    }

    function atualizarVariacaoSelecionada(row, resetValues) {
        const variationId = row.querySelector('[data-field="variation"]').value;
        const variation = catalog
            .flatMap((product) => product.variations)
            .find((item) => item.id === variationId);
        const quantity = row.querySelector('[data-field="quantity"]');
        const price = row.querySelector('[data-field="unit-price"]');
        const stock = row.querySelector(".estoque-item-venda");

        if (!variation) {
            quantity.removeAttribute("max");
            stock.textContent = "Selecione uma variação para consultar o saldo.";
            if (resetValues) {
                quantity.value = "";
                price.value = "";
            }
            atualizarResumo();
            return;
        }

        quantity.max = String(variation.stock);
        stock.textContent = `Disponível: ${formatarQuantidade(variation.stock)} ${variation.unit}`;
        if (resetValues) {
            quantity.value = "1";
            price.value = Number(variation.salePrice).toFixed(2);
        }
        atualizarResumo();
    }

    function criarLinhaItem() {
        const row = document.createElement("article");
        row.className = "linha-item-venda";
        row.dataset.rowId = String(++nextRowId);
        row.innerHTML = `
            <div class="cabecalho-linha-item-venda">
                <strong>Item ${nextRowId}</strong>
                <button class="acao-textual acao-textual-perigo" type="button" data-action="remove-sale-item" aria-label="Remover item ${nextRowId}">Remover</button>
            </div>
            <div class="campos-item-venda">
                <label class="campo-formulario campo-produto-venda">
                    <span>Produto <b aria-hidden="true">*</b></span>
                    <select data-field="product" required ${catalog.length === 0 ? "disabled" : ""}>
                        ${opcoesProdutos("")}
                    </select>
                </label>
                <label class="campo-formulario campo-variacao-venda">
                    <span>Variação <b aria-hidden="true">*</b></span>
                    <select data-field="variation" required disabled>
                        <option value="">Selecione uma variação</option>
                    </select>
                </label>
                <label class="campo-formulario">
                    <span>Quantidade <b aria-hidden="true">*</b></span>
                    <input data-field="quantity" type="number" min="0.001" step="any" placeholder="0" required>
                </label>
                <label class="campo-formulario">
                    <span>Preço unitário <b aria-hidden="true">*</b></span>
                    <input data-field="unit-price" type="number" min="0" step="0.01" placeholder="0,00" required>
                </label>
            </div>
            <div class="estoque-item-venda" aria-live="polite">Selecione uma variação para consultar o saldo.</div>
            <div class="total-linha-item-venda">Subtotal do item <strong>R$ 0,00</strong></div>
        `;
        root.querySelector("#lista-itens-venda").append(row);
        atualizarBotoesRemocao();
        return row;
    }

    function atualizarBotoesRemocao() {
        const rows = root.querySelectorAll(".linha-item-venda");
        rows.forEach((row) => {
            const button = row.querySelector('[data-action="remove-sale-item"]');
            button.disabled = rows.length <= 1;
        });
    }

    function atualizarResumo() {
        if (!root) {
            return;
        }

        let subtotalCents = 0;
        root.querySelectorAll(".linha-item-venda").forEach((row) => {
            const quantity = Number(row.querySelector('[data-field="quantity"]').value);
            const unitPrice = Number(row.querySelector('[data-field="unit-price"]').value);
            const lineCents = Number.isFinite(quantity) && quantity > 0 && Number.isFinite(unitPrice) && unitPrice >= 0
                ? Math.round(quantity * unitPrice * 100)
                : 0;
            subtotalCents += lineCents;
            row.querySelector(".total-linha-item-venda strong").textContent = formatarMoeda(lineCents / 100);
        });

        const input = root.querySelector("#sale-discount-percent");
        const rawPercent = Number(input.value);
        const discountPercent = Number.isFinite(rawPercent) && rawPercent >= 0
            ? Math.min(rawPercent, 100)
            : 0;
        const discountCents = Math.round(subtotalCents * discountPercent / 100);
        root.querySelector("#sale-subtotal").textContent = formatarMoeda(subtotalCents / 100);
        root.querySelector("#sale-discount-amount").textContent = formatarMoeda(discountCents / 100);
        root.querySelector("#sale-total").textContent = formatarMoeda((subtotalCents - discountCents) / 100);
    }

    function exibirHistoricoVendas() {
        const history = root.querySelector("#sales-history");
        const total = sales.length;
        const pageCount = Math.max(1, Math.ceil(total / pageSize));
        currentPage = Math.min(currentPage, pageCount);
        const totalConcluidas = sales.filter((sale) => sale.status === "completed").length;
        const totalCanceladas = sales.filter((sale) => sale.status === "cancelled").length;
        root.querySelector("#total-historico-vendas").textContent =
            `${totalConcluidas} concluídas · ${totalCanceladas} canceladas`;

        if (total === 0) {
            history.innerHTML = `
                <div class="historico-vendas-vazio">
                    <strong>Nenhuma venda registrada</strong>
                    <span>As vendas concluídas aparecerão aqui.</span>
                </div>
            `;
            return;
        }

        const start = (currentPage - 1) * pageSize;
        const pageSales = sales.slice(start, start + pageSize);
        history.innerHTML = `
            <div class="area-tabela-vendas">
                <table class="tabela-vendas">
                    <thead>
                        <tr><th>Data e hora</th><th>Cliente e itens</th><th>Pagamento / canal</th><th>Vendedor</th><th>Total</th><th>Situação</th></tr>
                    </thead>
                    <tbody>
                        ${pageSales.map((sale) => `
                            <tr>
                                <td class="data-venda">${escaparHTML(new Date(sale.date).toLocaleString("pt-BR"))}</td>
                                <td>
                                    <strong>${escaparHTML(sale.customer || "Cliente não informado")}</strong>
                                    <div class="resumo-item-venda">
                                        ${sale.items.map((item) => `
                                            <span>${escaparHTML(item.productName)} — ${escaparHTML(item.variationName)} × ${formatarQuantidade(item.quantity)}</span>
                                        `).join("")}
                                    </div>
                                    <small>Subtotal ${formatarMoeda(sale.subtotal)} · Desconto ${formatarMoeda(sale.discountAmount)} (${formatarQuantidade(sale.discountPercent || 0)}%)</small>
                                </td>
                                <td>${escaparHTML(rotulosFormasPagamento[sale.paymentMethod] || "Não informado")}<small class="canal-venda">${escaparHTML((rotulosCanaisVenda[sale.channel] || "Canal não informado").toLocaleUpperCase("pt-BR"))}</small></td>
                                <td>${escaparHTML(sale.employee || "Não informado")}</td>
                                <td class="celula-total-venda">${formatarMoeda(sale.total)}</td>
                                <td class="celula-situacao-venda">
                                    ${sale.status === "cancelled"
                                        ? `<span class="selo-venda-cancelada">Cancelada</span><small>${escaparHTML(sale.cancelledAt ? new Date(sale.cancelledAt).toLocaleString("pt-BR") : "")} · ${escaparHTML(sale.cancellationReason || "Motivo não informado")}</small>`
                                        : `<span class="selo-venda-concluida">Concluída</span><button class="acao-textual acao-textual-perigo botao-cancelar-venda" type="button" data-action="cancel-sale" data-sale-id="${escaparHTML(sale.id)}">Cancelar venda</button>`}
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
            <div class="paginacao-vendas">
                <button class="botao-secundario" type="button" data-page-direction="-1" ${currentPage <= 1 ? "disabled" : ""}>Anterior</button>
                <span>Página ${currentPage} de ${pageCount} · ${total} registros</span>
                <button class="botao-secundario" type="button" data-page-direction="1" ${currentPage >= pageCount ? "disabled" : ""}>Próxima</button>
            </div>
        `;
    }

    async function atualizarCatalogo() {
        catalog = await window.ServicoVendas.obterCatalogo();
        root.querySelector("#sales-no-products").hidden = catalog.length > 0;
        root.querySelector("#sale-form [type='submit']").disabled = catalog.length === 0;

        root.querySelectorAll(".linha-item-venda").forEach((row) => {
            const productId = row.querySelector('[data-field="product"]').value;
            const variationId = row.querySelector('[data-field="variation"]').value;
            const productSelect = row.querySelector('[data-field="product"]');
            productSelect.innerHTML = opcoesProdutos(productId);
            productSelect.disabled = catalog.length === 0;
            productSelect.value = catalog.some((product) => product.id === productId) ? productId : "";
            preencherOpcoesVariacoes(row, productSelect.value, variationId, false);
        });
        return true;
    }

    async function atualizarVendas() {
        try {
            sales = await window.ServicoVendas.listarVendas();
            exibirHistoricoVendas();
            return true;
        } catch (error) {
            root.querySelector("#sales-history").innerHTML = `
                <div class="erro-armazenamento" role="alert">
                    Não foi possível carregar as vendas: ${escaparHTML(error.message || "erro desconhecido.")}
                </div>
            `;
            return false;
        }
    }

    async function cancelarVendaRegistrada(saleId, button) {
        const sale = sales.find((item) => item.id === saleId);
        if (!sale || sale.status !== "completed") {
            definirRetorno("Esta venda não está disponível para cancelamento.", "error");
            return;
        }

        const confirmado = window.confirm(
            `Cancelar a venda de ${formatarMoeda(sale.total)}? O estoque dos itens será devolvido e a venda ficará marcada como cancelada.`
        );
        if (!confirmado) {
            return;
        }

        const motivo = window.prompt("Informe o motivo do cancelamento:", "Correção de venda");
        if (motivo === null) {
            return;
        }
        if (!motivo.trim() || motivo.trim().length > 300) {
            definirRetorno("Informe um motivo com até 300 caracteres.", "error");
            return;
        }

        const tela = root;
        button.disabled = true;
        button.textContent = "Cancelando...";
        try {
            await window.ServicoVendas.cancelarVenda(saleId, motivo);
        } catch (error) {
            if (tela && tela.isConnected) {
                definirRetorno(error.message || "Não foi possível cancelar a venda.", "error");
                button.disabled = false;
                button.textContent = "Cancelar venda";
            }
            return;
        }

        if (!tela || !tela.isConnected) {
            return;
        }

        try {
            await atualizarCatalogo();
            const historicoAtualizado = await atualizarVendas();
            definirRetorno(
                historicoAtualizado
                    ? "Venda cancelada; o estoque foi devolvido. Agora registre novamente com os dados corretos."
                    : "Venda cancelada e estoque devolvido, mas não foi possível atualizar o histórico da tela. Reabra Vendas para conferir.",
                historicoAtualizado ? "success" : "error"
            );
        } catch (error) {
            definirRetorno(
                `Venda cancelada e estoque devolvido, mas a tela não foi atualizada: ${error.message || "erro desconhecido."}`,
                "error"
            );
        }
    }

    async function enviarFormulario(event) {
        event.preventDefault();
        const form = event.target;
        const formRoot = root;
        if (!form.reportValidity()) {
            const invalidField = Array.from(form.querySelectorAll("input, select"))
                .find((field) => !field.checkValidity());
            let message = "Confira os campos da venda e preencha valores válidos.";
            if (invalidField && invalidField.dataset.field === "quantity" && invalidField.validity.rangeOverflow) {
                const row = invalidField.closest(".linha-item-venda");
                const variationId = row.querySelector('[data-field="variation"]').value;
                const variation = catalog
                    .flatMap((product) => product.variations)
                    .find((item) => item.id === variationId);
                message = variation
                    ? `A quantidade não pode superar o estoque disponível (${formatarQuantidade(variation.stock)} ${variation.unit}).`
                    : "A quantidade não pode superar o estoque disponível.";
            }
            root.querySelector("#sale-form-message").textContent = message;
            root.querySelector("#sale-form-message").className = "mensagem-formulario mensagem-formulario-erro";
            if (invalidField) {
                invalidField.focus();
            }
            return;
        }

        const items = Array.from(root.querySelectorAll(".linha-item-venda")).map((row) => ({
            productId: row.querySelector('[data-field="product"]').value,
            variationId: row.querySelector('[data-field="variation"]').value,
            quantity: row.querySelector('[data-field="quantity"]').value,
            unitPrice: row.querySelector('[data-field="unit-price"]').value
        }));
        const input = {
            customer: form.elements.customer.value,
            employee: form.elements.employee.value,
            paymentMethod: form.elements.paymentMethod.value,
            channel: form.elements.channel.value,
            discountPercent: form.elements.discountPercent.value,
            items
        };
        const submitButton = form.querySelector('[type="submit"]');
        submitButton.disabled = true;
        submitButton.textContent = "Registrando venda...";
        root.querySelector("#sale-form-message").textContent = "";
        root.querySelector("#sale-form-message").className = "mensagem-formulario";

        let result;
        try {
            result = await window.ServicoVendas.criarVenda(input);
        } catch (error) {
            if (!formRoot.isConnected) {
                return;
            }
            const message = root.querySelector("#sale-form-message");
            message.textContent = error.message || "Não foi possível registrar a venda.";
            message.className = "mensagem-formulario mensagem-formulario-erro";
            submitButton.disabled = false;
            submitButton.textContent = "Confirmar venda";
            return;
        }

        if (!formRoot.isConnected) {
            return;
        }

        form.reset();
        root.querySelector("#lista-itens-venda").innerHTML = "";
        nextRowId = 0;
        criarLinhaItem();
        atualizarResumo();
        currentPage = 1;
        const catalogUpdated = await atualizarCatalogo();
        const historyUpdated = await atualizarVendas();
        definirRetorno(
            catalogUpdated && historyUpdated
                ? `Venda concluída com sucesso. Total: ${formatarMoeda(result.sale.total)}. O estoque foi atualizado.`
                : "Venda registrada e estoque atualizado, mas não foi possível atualizar todos os dados da tela. Reabra Vendas para conferir.",
            catalogUpdated && historyUpdated ? "success" : "error"
        );
        submitButton.disabled = catalog.length === 0;
        submitButton.textContent = "Confirmar venda";
    }

    function vincularEventos() {
        root.addEventListener("submit", (event) => {
            if (event.target.id === "sale-form") {
                enviarFormulario(event);
            }
        });
        root.addEventListener("click", (event) => {
            const action = event.target.closest("[data-action]");
            if (action && action.dataset.action === "add-sale-item") {
                criarLinhaItem();
                return;
            }
            if (action && action.dataset.action === "remove-sale-item") {
                if (root.querySelectorAll(".linha-item-venda").length > 1) {
                    action.closest(".linha-item-venda").remove();
                    atualizarBotoesRemocao();
                    atualizarResumo();
                }
                return;
            }
            if (action && action.dataset.action === "cancel-sale") {
                cancelarVendaRegistrada(action.dataset.saleId, action);
                return;
            }

            const pageButton = event.target.closest("[data-page-direction]");
            if (pageButton && !pageButton.disabled) {
                currentPage += Number(pageButton.dataset.pageDirection);
                exibirHistoricoVendas();
            }
        });
        root.addEventListener("change", (event) => {
            const row = event.target.closest(".linha-item-venda");
            if (row && event.target.dataset.field === "product") {
                preencherOpcoesVariacoes(row, event.target.value, "", true);
            } else if (row && event.target.dataset.field === "variation") {
                atualizarVariacaoSelecionada(row, true);
            } else if (event.target.id === "sale-discount-percent") {
                atualizarResumo();
            }
        });
        root.addEventListener("input", (event) => {
            if (event.target.matches('[data-field="quantity"], [data-field="unit-price"], #sale-discount-percent')) {
                atualizarResumo();
            }
        });
    }

    async function montar(container) {
        desmontar();
        root = container;
        montarEstrutura();
        criarLinhaItem();

        try {
            await atualizarCatalogo();
            await atualizarVendas();
        } catch (error) {
            root.querySelector("#sales-history").innerHTML = `
                <div class="erro-armazenamento" role="alert">
                    Não foi possível abrir Vendas: ${escaparHTML(error.message || "erro desconhecido.")}
                </div>
            `;
        }
    }

    function desmontar() {
        window.clearTimeout(timerRetorno);
        timerRetorno = undefined;
        root = undefined;
        catalog = [];
        sales = [];
        currentPage = 1;
        nextRowId = 0;
    }

    return { montar, desmontar };
})();

