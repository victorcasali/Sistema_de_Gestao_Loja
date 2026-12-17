window.TelaVendas = (() => {
    const pageSize = 10;
    const saleItemsPageSize = 10;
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
    let saleItems = [];
    let currentPage = 1;
    let saleItemsPage = 1;
    let nextSaleItemId = 0;
    let editingSaleItemId;
    let selectedProductId = "";
    let historySearch = "";
    let historySortColumn;
    let historySortDirection = "asc";
    let timerRetorno;
    let customerCatalog = [];
    const rascunhoKey = "tellus-sistema-venda-em-andamento";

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

    function imprimirComprovante(sale) {
        const itens = sale.items.map((item) => `
            <tr><td>${escaparHTML(item.productName)} — ${escaparHTML(item.variationName)}</td><td>${formatarQuantidade(item.quantity)}</td><td>${formatarMoeda(item.unitPrice)}</td><td>${formatarMoeda(item.total)}</td></tr>
        `).join("");
        const html = `<!doctype html><html><head><meta charset="utf-8"><title>Comprovante ${escaparHTML(sale.id)}</title><style>body{font-family:Arial,sans-serif;width:280px;margin:20px auto}table{width:100%;border-collapse:collapse;font-size:12px}td,th{border-bottom:1px solid #ccc;padding:6px 3px;text-align:left}h1{font-size:18px;text-align:center}.total{text-align:right;font-size:16px;font-weight:bold}@media print{body{margin:0}}</style></head><body><h1>Caminhos da Cigana</h1><p>Venda: ${escaparHTML(sale.id)}<br>${escaparHTML(new Date(sale.date).toLocaleString("pt-BR"))}<br>Cliente: ${escaparHTML(sale.customer || "Não informado")}</p><table><thead><tr><th>Item</th><th>Qtd</th><th>Preço</th><th>Total</th></tr></thead><tbody>${itens}</tbody></table><p class="total">Total: ${formatarMoeda(sale.total)}</p><p>Pagamento: ${escaparHTML(rotulosFormasPagamento[sale.paymentMethod] || "Não informado")}</p></body></html>`;
        const janela = window.open("", "_blank", "width=360,height=600");
        if (!janela) {
            definirRetorno("O navegador bloqueou a abertura do comprovante.", "error");
            return;
        }
        janela.document.write(html);
        janela.document.close();
        janela.focus();
        janela.onload = () => janela.print();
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
                                <input name="customer" id="sale-customer-name" type="search" maxlength="120" placeholder="Digite o nome ou telefone" list="sale-customer-options" autocomplete="off">
                                <datalist id="sale-customer-options"></datalist>
                                <input name="customerId" id="sale-customer-id" type="hidden" value="">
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
                                    <option value="fiado">Fiado</option>
                                </select>
                            </label>
                            <label class="campo-formulario">
                                <span>Parcelas</span>
                                <input name="installments" type="number" min="1" max="12" step="1" value="1">
                            </label>
                            <label class="campo-formulario">
                                <span>Usar cashback</span>
                                <input name="cashbackUsed" type="number" min="0" step="0.01" value="0">
                            </label>
                            <label class="campo-formulario" id="sale-fiado-due-field" hidden>
                                <span>Vencimento do fiado</span>
                                <input name="dueDate" type="date">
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
                    </form>

                    <div class="cabecalho-itens-venda">
                        <div>
                            <h3>Produtos e variações</h3>
                            <p>Pesquise pelo nome, escolha uma variação e adicione à lista. Você pode editar os itens antes de confirmar.</p>
                        </div>
                    </div>
                    <form id="sale-item-form" class="editor-item-venda" novalidate>
                        <div class="campos-item-venda">
                            <label class="campo-formulario campo-produto-venda">
                                <span>Produto</span>
                                <span class="busca-produto-venda">
                                    <input id="sale-product-search" type="search" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="sale-product-suggestions" autocomplete="off" placeholder="Digite o nome ou código">
                                    <button id="sale-product-toggle" class="botao-alternar-lista-produtos" type="button" aria-label="Mostrar todos os produtos" aria-expanded="false" aria-controls="sale-product-suggestions"><span aria-hidden="true">▾</span></button>
                                    <span id="sale-product-suggestions" class="sugestoes-produtos-venda" role="listbox" aria-label="Sugestões de produtos" hidden></span>
                                </span>
                            </label>
                            <label class="campo-formulario campo-variacao-venda">
                                <span>Variação</span>
                                <select id="sale-variation" disabled>
                                    <option value="">Selecione uma variação</option>
                                </select>
                            </label>
                            <label class="campo-formulario">
                                <span>Quantidade</span>
                                <input id="sale-quantity" type="number" min="0.001" step="any" placeholder="0">
                            </label>
                            <label class="campo-formulario">
                                <span>Preço unitário</span>
                                <input id="sale-unit-price" type="number" min="0" step="0.01" placeholder="0,00">
                            </label>
                        </div>
                        <div id="sale-item-stock" class="estoque-item-venda" aria-live="polite">Pesquise e selecione um produto para consultar o estoque.</div>
                        <div id="sale-item-message" class="mensagem-formulario" role="alert"></div>
                        <div class="acoes-editor-item-venda">
                            <button id="sale-item-submit" class="botao-secundario" type="submit">+ Adicionar item à venda</button>
                            <button class="acao-textual" type="button" data-action="cancel-sale-item-edit" hidden>Cancelar edição</button>
                        </div>
                    </form>
                    <form id="sale-misc-form" class="editor-item-venda" novalidate>
                        <div class="campos-item-venda">
                            <label class="campo-formulario"><span>Item avulso</span><input id="sale-misc-name" type="text" maxlength="120" placeholder="Descrição do item"></label>
                            <label class="campo-formulario"><span>Quantidade</span><input id="sale-misc-quantity" type="number" min="0.001" step="any" value="1"></label>
                            <label class="campo-formulario"><span>Preço unitário</span><input id="sale-misc-price" type="number" min="0" step="0.01" value="0"></label>
                        </div>
                        <div class="acoes-editor-item-venda">
                            <button class="botao-secundario" type="submit">+ Adicionar item avulso</button>
                        </div>
                    </form>

                    <section class="lista-itens-venda" aria-label="Itens adicionados à venda">
                        <div id="sale-items-list" aria-live="polite"></div>
                    </section>

                    <div class="totais-venda">
                        <label class="campo-formulario campo-desconto-venda">
                            <span>Desconto sobre a venda (%) <b aria-hidden="true">*</b></span>
                            <input id="sale-discount-percent" form="sale-form" name="discountPercent" type="number" min="0" max="100" step="0.01" value="0" required>
                        </label>
                        <div class="linha-total-venda"><span>Subtotal</span><strong id="sale-subtotal">R$ 0,00</strong></div>
                        <div class="linha-total-venda"><span>Desconto</span><strong id="sale-discount-amount">R$ 0,00</strong></div>
                        <div class="linha-total-venda total-geral-venda"><span>Total</span><strong id="sale-total">R$ 0,00</strong></div>
                    </div>
                    <div id="sale-form-message" class="mensagem-formulario" role="alert"></div>
                    <button class="botao-principal botao-confirmar-venda" type="submit" form="sale-form">Confirmar venda</button>
                </section>

                <section class="painel-vendas painel-historico-vendas" aria-labelledby="sales-history-title">
                    <div class="cabecalho-secao-vendas">
                        <div>
                            <h2 id="sales-history-title">Vendas registradas</h2>
                            <p>As mais recentes aparecem primeiro.</p>
                        </div>
                        <span id="total-historico-vendas" class="total-historico-vendas">0 vendas</span>
                    </div>
                    ${window.InteracaoTabelas.criarFiltro("sales-history", historySearch, "Filtrar vendas")}
                    <div id="sales-history" aria-live="polite"></div>
                </section>
            </div>
            <div id="retorno-vendas" class="retorno-vendas" role="status"></div>
            <footer class="rodape-pagina">Cada venda é gravada junto com a baixa do estoque.</footer>
        `;

        vincularEventos();
    }

    function obterRotuloProduto(product) {
        return `${product.name} · ${product.code}`;
    }

    function normalizarBusca(value) {
        return String(value || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
    }

    function fecharSugestoesProdutos() {
        const input = root.querySelector("#sale-product-search");
        const toggle = root.querySelector("#sale-product-toggle");
        const suggestions = root.querySelector("#sale-product-suggestions");
        input.setAttribute("aria-expanded", "false");
        toggle.setAttribute("aria-expanded", "false");
        suggestions.hidden = true;
    }

    function atualizarSugestoesProdutos(mostrarTodos) {
        const query = root.querySelector("#sale-product-search").value.trim();
        const suggestions = root.querySelector("#sale-product-suggestions");
        const shouldOpen = Boolean(mostrarTodos || query);
        const normalizedQuery = normalizarBusca(query);
        const matches = mostrarTodos
            ? catalog
            : query
                ? catalog.filter((product) => normalizarBusca(`${product.name} ${product.code}`).includes(normalizedQuery))
            : [];
        suggestions.innerHTML = matches.length
            ? matches.map((product) => `
                <button class="opcao-sugestao-produto" type="button" role="option" aria-selected="false" data-product-option="${escaparHTML(product.id)}">
                    <strong>${escaparHTML(product.name)}</strong>
                    <small>${escaparHTML(product.code)}</small>
                </button>
            `).join("")
            : shouldOpen
                ? '<span class="sem-sugestoes-produtos">Nenhum produto encontrado.</span>'
                : "";
        suggestions.hidden = !shouldOpen;
        const expanded = String(shouldOpen);
        root.querySelector("#sale-product-search").setAttribute("aria-expanded", expanded);
        root.querySelector("#sale-product-toggle").setAttribute("aria-expanded", expanded);
    }

    function selecionarProduto(productId) {
        const product = catalog.find((item) => item.id === productId);
        if (!product) {
            return;
        }

        selectedProductId = product.id;
        root.querySelector("#sale-product-search").value = obterRotuloProduto(product);
        root.querySelector("#sale-item-message").textContent = "";
        root.querySelector("#sale-item-message").className = "mensagem-formulario";
        fecharSugestoesProdutos();
        preencherOpcoesVariacoes(product.id, "", true);
    }

    function preencherOpcoesVariacoes(productId, selectedVariationId, resetValues) {
        const product = catalog.find((item) => item.id === productId);
        const select = root.querySelector("#sale-variation");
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
        atualizarVariacaoSelecionada(resetValues);
    }

    function atualizarVariacaoSelecionada(resetValues) {
        const variationId = root.querySelector("#sale-variation").value;
        const product = catalog.find((item) => item.id === selectedProductId);
        const variation = product && product.variations.find((item) => item.id === variationId);
        const quantity = root.querySelector("#sale-quantity");
        const price = root.querySelector("#sale-unit-price");
        const stock = root.querySelector("#sale-item-stock");

        if (!variation) {
            quantity.removeAttribute("max");
            stock.textContent = "Selecione uma variação para consultar o saldo.";
            if (resetValues) {
                quantity.value = "";
                price.value = "";
            }
            return;
        }

        quantity.max = String(variation.stock);
        stock.textContent = `Disponível: ${formatarQuantidade(variation.stock)} ${variation.unit}`;
        if (resetValues) {
            quantity.value = "1";
            price.value = Number(variation.salePrice).toFixed(2);
        }
    }

    function redefinirEditorItem() {
        editingSaleItemId = undefined;
        selectedProductId = "";
        root.querySelector("#sale-item-form").reset();
        root.querySelector("#sale-variation").innerHTML = '<option value="">Selecione uma variação</option>';
        root.querySelector("#sale-variation").disabled = true;
        root.querySelector("#sale-quantity").removeAttribute("max");
        root.querySelector("#sale-item-stock").textContent = "Pesquise e selecione um produto para consultar o estoque.";
        root.querySelector("#sale-item-message").textContent = "";
        root.querySelector("#sale-item-message").className = "mensagem-formulario";
        root.querySelector("#sale-item-submit").textContent = "+ Adicionar item à venda";
        root.querySelector('[data-action="cancel-sale-item-edit"]').hidden = true;
        fecharSugestoesProdutos();
    }

    function atualizarResumo() {
        if (!root) {
            return;
        }

        let subtotalCents = 0;
        saleItems.forEach((item) => {
            const lineCents = Math.round(item.quantity * item.unitPrice * 100);
            subtotalCents += lineCents;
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

    function exibirItensVenda() {
        const list = root.querySelector("#sale-items-list");
        const pageCount = Math.max(1, Math.ceil(saleItems.length / saleItemsPageSize));
        saleItemsPage = Math.min(saleItemsPage, pageCount);

        if (saleItems.length === 0) {
            list.innerHTML = '<div class="itens-venda-vazios">Os itens adicionados aparecerão aqui.</div>';
            atualizarResumo();
            return;
        }

        const start = (saleItemsPage - 1) * saleItemsPageSize;
        const visibleItems = saleItems.slice(start, start + saleItemsPageSize);
        list.innerHTML = `
            <div class="lista-resumo-itens-venda">
                ${visibleItems.map((item) => `
                    <article class="item-resumo-venda">
                        <div class="texto-resumo-venda">
                            <strong>${escaparHTML(item.productName)} — ${escaparHTML(item.variationName)}</strong>
                            <span>${formatarQuantidade(item.quantity)} ${escaparHTML(item.unit)} × ${formatarMoeda(item.unitPrice)} = <b>${formatarMoeda(item.quantity * item.unitPrice)}</b></span>
                        </div>
                        <div class="acoes-item-venda">
                            <button class="acao-textual" type="button" data-action="edit-sale-item" data-item-id="${item.id}">Editar</button>
                            <button class="acao-textual acao-textual-perigo" type="button" data-action="remove-sale-item" data-item-id="${item.id}">Remover</button>
                        </div>
                    </article>
                `).join("")}
            </div>
            ${pageCount > 1 ? `
                <nav class="paginacao-lista paginacao-itens-venda" aria-label="Paginação dos itens da venda">
                    <span>Mostrando ${start + 1}–${Math.min(start + saleItemsPageSize, saleItems.length)} de ${saleItems.length} itens</span>
                    <div>
                        <button class="botao-secundario" type="button" data-sale-items-page="-1" ${saleItemsPage <= 1 ? "disabled" : ""}>Anterior</button>
                        <span>Página ${saleItemsPage} de ${pageCount}</span>
                        <button class="botao-secundario" type="button" data-sale-items-page="1" ${saleItemsPage >= pageCount ? "disabled" : ""}>Próxima</button>
                    </div>
                </nav>
            ` : ""}
        `;
        atualizarResumo();
    }

    function selecionarProdutoPeloTexto() {
        const value = root.querySelector("#sale-product-search").value.trim();
        atualizarSugestoesProdutos(false);
        root.querySelector("#sale-item-message").textContent = "";
        root.querySelector("#sale-item-message").className = "mensagem-formulario";
        selectedProductId = "";
        preencherOpcoesVariacoes("", "", true);
        root.querySelector("#sale-item-stock").textContent = value
            ? "Escolha um produto disponível nas sugestões."
            : "Pesquise e selecione um produto para consultar o estoque.";
    }

    function adicionarOuEditarItem(event) {
        event.preventDefault();
        const form = root.querySelector("#sale-item-form");
        if (!form.reportValidity()) {
            const invalidField = Array.from(form.querySelectorAll("input, select"))
                .find((field) => !field.checkValidity());
            if (invalidField) {
                invalidField.focus();
            }
            return;
        }

        const product = catalog.find((item) => item.id === selectedProductId);
        const variationId = root.querySelector("#sale-variation").value;
        const variation = product && product.variations.find((item) => item.id === variationId);
        const quantity = Number(root.querySelector("#sale-quantity").value);
        const unitPrice = Number(root.querySelector("#sale-unit-price").value);
        const message = root.querySelector("#sale-item-message");

        if (!product || !variation) {
            message.textContent = "Selecione um produto e uma variação disponíveis.";
            message.className = "mensagem-formulario mensagem-formulario-erro";
            root.querySelector("#sale-product-search").focus();
            return;
        }
        if (!Number.isFinite(quantity) || quantity <= 0 || quantity > variation.stock) {
            message.textContent = `Informe uma quantidade maior que zero e até ${formatarQuantidade(variation.stock)} ${variation.unit}.`;
            message.className = "mensagem-formulario mensagem-formulario-erro";
            root.querySelector("#sale-quantity").focus();
            return;
        }
        if (root.querySelector("#sale-unit-price").value.trim() === "" || !Number.isFinite(unitPrice) || unitPrice < 0) {
            message.textContent = "Informe um preço unitário válido.";
            message.className = "mensagem-formulario mensagem-formulario-erro";
            root.querySelector("#sale-unit-price").focus();
            return;
        }

        const item = {
            id: editingSaleItemId || ++nextSaleItemId,
            productId: product.id,
            productName: product.name,
            variationId: variation.id,
            variationName: variation.name,
            unit: variation.unit,
            quantity,
            unitPrice
        };
        if (editingSaleItemId) {
            saleItems = saleItems.map((current) => current.id === editingSaleItemId ? item : current);
        } else {
            saleItems.push(item);
        }
        saleItemsPage = Math.ceil(saleItems.length / saleItemsPageSize);
        redefinirEditorItem();
        exibirItensVenda();
    }

    function editarItemVenda(itemId) {
        const item = saleItems.find((current) => current.id === itemId);
        if (!item) {
            return;
        }
        editingSaleItemId = item.id;
        selectedProductId = item.productId;
        root.querySelector("#sale-product-search").value = obterRotuloProduto(catalog.find((product) => product.id === item.productId) || { name: item.productName, code: "" });
        preencherOpcoesVariacoes(item.productId, item.variationId, false);
        root.querySelector("#sale-quantity").value = String(item.quantity);
        root.querySelector("#sale-unit-price").value = Number(item.unitPrice).toFixed(2);
        root.querySelector("#sale-item-submit").textContent = "Salvar correção";
        root.querySelector('[data-action="cancel-sale-item-edit"]').hidden = false;
        root.querySelector("#sale-item-message").textContent = "";
        root.querySelector("#sale-quantity").focus();
    }

    function exibirHistoricoVendas() {
        const history = root.querySelector("#sales-history");
        const total = sales.length;
        const totalConcluidas = sales.filter((sale) => sale.status === "completed").length;
        const totalCanceladas = sales.filter((sale) => sale.status === "cancelled").length;
        root.querySelector("#total-historico-vendas").textContent =
            `${totalConcluidas} concluídas · ${totalCanceladas} canceladas`;

        const rows = sales.map((sale) => `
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
                        : `<span class="selo-venda-concluida">Concluída</span><div class="acoes-situacao-venda"><button class="botao-acao-venda" type="button" data-action="print-sale" data-sale-id="${escaparHTML(sale.id)}">Comprovante</button><button class="botao-acao-venda" type="button" data-action="whatsapp-sale" data-sale-id="${escaparHTML(sale.id)}">WhatsApp</button><button class="botao-acao-venda botao-acao-venda-perigo" type="button" data-action="cancel-sale" data-sale-id="${escaparHTML(sale.id)}">Cancelar</button></div>`}
                </td>
            </tr>
        `);
        const filteredRows = window.InteracaoTabelas.filtrarEOrdenar(
            rows,
            historySearch,
            historySortColumn,
            historySortDirection
        );
        const pageCount = Math.max(1, Math.ceil(filteredRows.length / pageSize));
        currentPage = Math.min(currentPage, pageCount);
        if (filteredRows.length === 0) {
            history.innerHTML = `
                <div class="historico-vendas-vazio">
                    <strong>${total === 0 ? "Nenhuma venda registrada" : "Nenhuma venda encontrada"}</strong>
                    <span>${total === 0 ? "As vendas concluídas aparecerão aqui." : "Tente outro nome de cliente, produto ou vendedor."}</span>
                </div>
            `;
            return;
        }

        const start = (currentPage - 1) * pageSize;
        const visibleRows = filteredRows.slice(start, start + pageSize);
        history.innerHTML = `
            <div class="area-tabela-vendas">
                <table class="tabela-vendas">
                    <thead>
                        <tr>${window.InteracaoTabelas.criarCabecalhos(
                            ["Data e hora", "Cliente e itens", "Pagamento / canal", "Vendedor", "Total", "Situação"],
                            "sales-history",
                            historySortColumn,
                            historySortDirection
                        )}</tr>
                    </thead>
                    <tbody>${visibleRows.join("")}</tbody>
                </table>
            </div>
            <div class="paginacao-vendas">
                <button class="botao-secundario" type="button" data-page-direction="-1" ${currentPage <= 1 ? "disabled" : ""}>Anterior</button>
                <span>Página ${currentPage} de ${pageCount} · ${filteredRows.length} registros</span>
                <button class="botao-secundario" type="button" data-page-direction="1" ${currentPage >= pageCount ? "disabled" : ""}>Próxima</button>
            </div>
        `;
    }

    async function atualizarCatalogo() {
        catalog = await window.ServicoVendas.obterCatalogo();
        root.querySelector("#sales-no-products").hidden = catalog.length > 0;
        root.querySelector("[form='sale-form'][type='submit']").disabled = catalog.length === 0;
        root.querySelector("#sale-item-submit").disabled = catalog.length === 0;
        root.querySelector("#sale-product-search").disabled = catalog.length === 0;
        root.querySelector("#sale-product-toggle").disabled = catalog.length === 0;
        const product = catalog.find((item) => item.id === selectedProductId);
        if (product) {
            root.querySelector("#sale-product-search").value = obterRotuloProduto(product);
            preencherOpcoesVariacoes(product.id, root.querySelector("#sale-variation").value, false);
        } else {
            selectedProductId = "";
            root.querySelector("#sale-product-search").value = "";
            preencherOpcoesVariacoes("", "", true);
        }
        atualizarSugestoesProdutos(false);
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
            const invalidField = Array.from(form.elements)
                .find((field) => !field.checkValidity());
            const message = "Confira os campos da venda e preencha valores válidos.";
            root.querySelector("#sale-form-message").textContent = message;
            root.querySelector("#sale-form-message").className = "mensagem-formulario mensagem-formulario-erro";
            if (invalidField) {
                invalidField.focus();
            }
            return;
        }

        if (saleItems.length === 0) {
            const message = root.querySelector("#sale-form-message");
            message.textContent = "Adicione pelo menos um item antes de confirmar a venda.";
            message.className = "mensagem-formulario mensagem-formulario-erro";
            root.querySelector("#sale-product-search").focus();
            return;
        }

        const items = saleItems.map((item) => ({
            isMisc: Boolean(item.isMisc),
            name: item.productName || "",
            productId: item.productId,
            variationId: item.variationId,
            quantity: item.quantity,
            unitPrice: item.unitPrice
        }));
        const input = {
            customer: form.elements.customer.value,
            customerId: form.elements.customerId.value,
            employee: form.elements.employee.value,
            paymentMethod: form.elements.paymentMethod.value,
            channel: form.elements.channel.value,
            discountPercent: form.elements.discountPercent.value,
            installments: form.elements.installments.value,
            cashbackUsed: form.elements.cashbackUsed.value,
            dueDate: form.elements.dueDate.value,
            items
        };
        const submitButton = root.querySelector("[form='sale-form'][type='submit']");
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
        root.querySelector("#sale-item-form").reset();
        root.querySelector("#sale-misc-form").reset();
        root.querySelector("#sale-customer-id").value = "";
        saleItems = [];
        saleItemsPage = 1;
        nextSaleItemId = 0;
        redefinirEditorItem();
        exibirItensVenda();
        sessionStorage.removeItem(rascunhoKey);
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
            } else if (event.target.id === "sale-item-form") {
                adicionarOuEditarItem(event);
            } else if (event.target.id === "sale-misc-form") {
                event.preventDefault();
                const name = root.querySelector("#sale-misc-name").value.trim();
                const quantity = Number(root.querySelector("#sale-misc-quantity").value);
                const unitPrice = Number(root.querySelector("#sale-misc-price").value);
                if (!name || !Number.isFinite(quantity) || quantity <= 0 || !Number.isFinite(unitPrice) || unitPrice < 0) {
                    definirRetorno("Informe descrição, quantidade e preço válidos para o item avulso.", "error");
                    return;
                }
                saleItems.push({
                    id: ++nextSaleItemId,
                    isMisc: true,
                    productId: "",
                    variationId: "",
                    productName: name,
                    variationName: "Item avulso",
                    quantity,
                    unitPrice,
                    unit: "un"
                });
                event.target.reset();
                exibirItensVenda();
                atualizarResumo();
            }
        });
        root.addEventListener("click", (event) => {
            const productOption = event.target.closest("[data-product-option]");
            if (productOption) {
                selecionarProduto(productOption.dataset.productOption);
                return;
            }
            if (event.target.closest("#sale-product-toggle")) {
                if (root.querySelector("#sale-product-suggestions").hidden) {
                    atualizarSugestoesProdutos(true);
                } else {
                    fecharSugestoesProdutos();
                }
                return;
            }
            if (!event.target.closest(".busca-produto-venda")) {
                fecharSugestoesProdutos();
            }

            const action = event.target.closest("[data-action]");
            if (action && action.dataset.action === "remove-sale-item") {
                const itemId = Number(action.dataset.itemId);
                saleItems = saleItems.filter((item) => item.id !== itemId);
                if (editingSaleItemId === itemId) {
                    redefinirEditorItem();
                }
                exibirItensVenda();
                return;
            }
            if (action && action.dataset.action === "edit-sale-item") {
                editarItemVenda(Number(action.dataset.itemId));
                return;
            }
            if (action && action.dataset.action === "cancel-sale-item-edit") {
                redefinirEditorItem();
                return;
            }
            if (action && action.dataset.action === "cancel-sale") {
                cancelarVendaRegistrada(action.dataset.saleId, action);
                return;
            }
            if (action && action.dataset.action === "print-sale") {
                const sale = sales.find((candidate) => candidate.id === action.dataset.saleId);
                if (sale) imprimirComprovante(sale);
                return;
            }
            if (action && action.dataset.action === "whatsapp-sale") {
                const sale = sales.find((candidate) => candidate.id === action.dataset.saleId);
                if (sale) {
                    (async () => {
                        let phone = "";
                        if (sale.customerId) {
                            const customers = await window.BancoDados.listarTodos("customers");
                            const customer = customers.find((candidate) => candidate.id === sale.customerId);
                            phone = customer ? customer.phone : "";
                        }
                        const message = `Venda concluída — ${formatarMoeda(sale.total)}. Obrigada pela preferência!`;
                        window.open(`https://wa.me/${phone ? "55" + phone : ""}?text=${encodeURIComponent(message)}`, "_blank");
                    })();
                }
                return;
            }

            const saleItemsPageButton = event.target.closest("[data-sale-items-page]");
            if (saleItemsPageButton && !saleItemsPageButton.disabled) {
                saleItemsPage += Number(saleItemsPageButton.dataset.saleItemsPage);
                exibirItensVenda();
                return;
            }

            const pageButton = event.target.closest("[data-page-direction]");
            if (pageButton && !pageButton.disabled) {
                currentPage += Number(pageButton.dataset.pageDirection);
                exibirHistoricoVendas();
                return;
            }

            const sortButton = event.target.closest("[data-table-sort='sales-history']");
            if (sortButton) {
                const column = Number(sortButton.dataset.sortColumn);
                historySortDirection = historySortColumn === column && historySortDirection === "asc" ? "desc" : "asc";
                historySortColumn = column;
                currentPage = 1;
                exibirHistoricoVendas();
            }
        });
        root.addEventListener("change", (event) => {
            if (event.target.id === "sale-variation") {
                atualizarVariacaoSelecionada(true);
            } else if (event.target.id === "sale-discount-percent") {
                atualizarResumo();
            } else if (event.target.name === "paymentMethod") {
                const campoFiado = root.querySelector("#sale-fiado-due-field");
                if (campoFiado) campoFiado.hidden = event.target.value !== "fiado";
            } else if (event.target.id === "sale-customer-name") {
                const customer = customerCatalog.find((candidate) => (
                    candidate.name.localeCompare(event.target.value, "pt-BR", { sensitivity: "base" }) === 0
                ));
                root.querySelector("#sale-customer-id").value = customer ? customer.id : "";
            }
            salvarRascunho();
        });
        root.addEventListener("input", (event) => {
            if (event.target.id === "sale-customer-name") {
                const value = event.target.value.trim();
                const customer = customerCatalog.find((candidate) => (
                    candidate.name.localeCompare(value, "pt-BR", { sensitivity: "base" }) === 0
                ));
                root.querySelector("#sale-customer-id").value = customer ? customer.id : "";
            }
            if (event.target.id === "sale-product-search") {
                selecionarProdutoPeloTexto();
            } else if (event.target.dataset.tableFilter === "sales-history") {
                historySearch = event.target.value;
                currentPage = 1;
                exibirHistoricoVendas();
            } else if (event.target.id === "sale-discount-percent") {
                atualizarResumo();
            }
            salvarRascunho();
        });
        root.addEventListener("keydown", (event) => {
            const option = event.target.closest("[data-product-option]");
            if (option) {
                if (event.key === "Escape") {
                    fecharSugestoesProdutos();
                    root.querySelector("#sale-product-search").focus();
                } else if (event.key === "ArrowDown" && option.nextElementSibling) {
                    event.preventDefault();
                    option.nextElementSibling.focus();
                } else if (event.key === "ArrowUp") {
                    event.preventDefault();
                    if (option.previousElementSibling && option.previousElementSibling.matches("[data-product-option]")) {
                        option.previousElementSibling.focus();
                    } else {
                        root.querySelector("#sale-product-search").focus();
                    }
                }
                return;
            }
            if (event.target.id !== "sale-product-search") {
                return;
            }
            if (event.key === "Escape") {
                fecharSugestoesProdutos();
            } else if (event.key === "ArrowDown") {
                if (root.querySelector("#sale-product-suggestions").hidden) {
                    atualizarSugestoesProdutos(true);
                }
                const firstOption = root.querySelector("[data-product-option]");
                if (firstOption) {
                    event.preventDefault();
                    firstOption.focus();
                }
            } else if (event.key === "Enter" && !root.querySelector("#sale-product-suggestions").hidden) {
                const firstOption = root.querySelector("[data-product-option]");
                if (firstOption) {
                    event.preventDefault();
                    selecionarProduto(firstOption.dataset.productOption);
                }
            }
        });
    }

    function salvarRascunho() {
        if (!root || !root.isConnected) {
            return;
        }
        const form = root.querySelector("#sale-form");
        if (!form) {
            return;
        }
        const draft = {
            customer: form.elements.customer.value,
            customerId: form.elements.customerId.value,
            paymentMethod: form.elements.paymentMethod.value,
            channel: form.elements.channel.value,
            installments: form.elements.installments.value,
            cashbackUsed: form.elements.cashbackUsed.value,
            dueDate: form.elements.dueDate.value,
            discountPercent: form.elements.discountPercent.value,
            employee: form.elements.employee.value,
            saleItems,
            selectedProductId,
            saleProductSearch: root.querySelector("#sale-product-search").value,
            saleVariation: root.querySelector("#sale-variation").value,
            saleQuantity: root.querySelector("#sale-quantity").value,
            saleUnitPrice: root.querySelector("#sale-unit-price").value
        };
        try {
            sessionStorage.setItem(rascunhoKey, JSON.stringify(draft));
        } catch {
            // O rascunho continua disponível enquanto a tela estiver aberta.
        }
    }

    function restaurarRascunho() {
        let draft;
        try {
            draft = JSON.parse(sessionStorage.getItem(rascunhoKey) || "null");
        } catch {
            draft = null;
        }
        if (!draft) {
            return;
        }
        const form = root.querySelector("#sale-form");
        form.elements.customer.value = draft.customer || "";
        form.elements.customerId.value = draft.customerId || "";
        form.elements.paymentMethod.value = draft.paymentMethod || "";
        form.elements.channel.value = draft.channel || "";
        form.elements.installments.value = draft.installments || "1";
        form.elements.cashbackUsed.value = draft.cashbackUsed || "0";
        form.elements.dueDate.value = draft.dueDate || "";
        form.elements.discountPercent.value = draft.discountPercent || "0";
        const employee = form.querySelector(`input[name="employee"][value="${draft.employee || ""}"]`);
        if (employee) employee.checked = true;
        saleItems = Array.isArray(draft.saleItems) ? draft.saleItems : [];
        selectedProductId = draft.selectedProductId || "";
        nextSaleItemId = saleItems.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0);
        root.querySelector("#sale-product-search").value = draft.saleProductSearch || "";
        root.querySelector("#sale-quantity").value = draft.saleQuantity || "";
        root.querySelector("#sale-unit-price").value = draft.saleUnitPrice || "";
        const campoFiado = root.querySelector("#sale-fiado-due-field");
        if (campoFiado) campoFiado.hidden = draft.paymentMethod !== "fiado";
        exibirItensVenda();
        atualizarResumo();
    }

    async function montar(container) {
        desmontar();
        root = container;
        montarEstrutura();
        exibirItensVenda();

        try {
            const customers = await window.BancoDados.listarTodos("customers");
            customerCatalog = customers
                .slice()
                .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
            const datalist = root.querySelector("#sale-customer-options");
            if (datalist) {
                datalist.innerHTML = customerCatalog
                    .map((customer) => `<option value="${escaparHTML(customer.name)}">${escaparHTML(customer.phone || "")}</option>`)
                    .join("");
            }
            restaurarRascunho();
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
        if (root) {
            salvarRascunho();
        }
        window.clearTimeout(timerRetorno);
        timerRetorno = undefined;
        root = undefined;
        catalog = [];
        sales = [];
        saleItems = [];
        currentPage = 1;
        saleItemsPage = 1;
        nextSaleItemId = 0;
        editingSaleItemId = undefined;
        selectedProductId = "";
        historySearch = "";
        historySortColumn = undefined;
        historySortDirection = "asc";
    }

    return { montar, desmontar };
})();

