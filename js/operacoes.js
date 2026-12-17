window.TelaOperacoes = (() => {
    let raiz;
    let abaAtiva = "orcamentos";
    let dados = {
        customers: [],
        quotes: [],
        fiados: [],
        cashbackLedger: [],
        purchases: [],
        cashSessions: [],
        cashMovements: []
    };

    function escapar(valor) {
        const elemento = document.createElement("span");
        elemento.textContent = String(valor ?? "");
        return elemento.innerHTML;
    }

    function moeda(valor) {
        return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(valor) || 0);
    }

    function data(valor) {
        if (!valor) return "-";
        return new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" }).format(new Date(valor));
    }

    function montarEstrutura() {
        raiz.innerHTML = `
            <section class="cabecalho-pagina">
                <div>
                    <p class="rotulo-superior">ATENDIMENTO E CONTROLE</p>
                    <h1>Operações</h1>
                    <p class="descricao-pagina">Centralize orçamentos, clientes, fiado, cashback, compras e caixa.</p>
                </div>
            </section>
            <nav class="abas-operacoes" aria-label="Módulos operacionais">
                <button type="button" data-aba="orcamentos" class="aba-operacao ativa">Orçamentos</button>
                <button type="button" data-aba="clientes" class="aba-operacao">Clientes</button>
                <button type="button" data-aba="fiado" class="aba-operacao">Fiado</button>
                <button type="button" data-aba="cashback" class="aba-operacao">Cashback</button>
                <button type="button" data-aba="compras" class="aba-operacao">Compras</button>
                <button type="button" data-aba="caixa" class="aba-operacao">Caixa</button>
                <button type="button" data-aba="planilhas" class="aba-operacao">Planilhas</button>
            </nav>
            <div id="conteudo-operacoes" class="conteudo-operacoes"></div>
            <div id="mensagem-operacoes" class="mensagem-operacoes" role="status"></div>
            <footer class="rodape-pagina">Os registros operacionais ficam armazenados neste dispositivo.</footer>
        `;
        raiz.querySelectorAll("[data-aba]").forEach((botao) => {
            botao.addEventListener("click", () => selecionarAba(botao.dataset.aba));
        });
    }

    function selecionarAba(aba) {
        abaAtiva = aba;
        raiz.querySelectorAll("[data-aba]").forEach((botao) => {
            botao.classList.toggle("ativa", botao.dataset.aba === aba);
        });
        renderizarAba();
    }

    function renderizarAba() {
        const conteudo = raiz.querySelector("#conteudo-operacoes");
        if (abaAtiva === "orcamentos") conteudo.innerHTML = renderizarOrcamentos();
        if (abaAtiva === "clientes") conteudo.innerHTML = renderizarClientes();
        if (abaAtiva === "fiado") conteudo.innerHTML = renderizarFiado();
        if (abaAtiva === "cashback") conteudo.innerHTML = renderizarCashback();
        if (abaAtiva === "compras") conteudo.innerHTML = renderizarCompras();
        if (abaAtiva === "caixa") conteudo.innerHTML = renderizarCaixa();
        if (abaAtiva === "planilhas") conteudo.innerHTML = renderizarPlanilhas();
        vincularAba();
    }

    function renderizarClientes() {
        return `
            <div class="grade-operacoes">
                <section class="painel-operacao">
                    <h2>Cadastrar cliente</h2>
                    <form id="form-cliente" class="formulario-operacao">
                        <input type="hidden" name="id">
                        <label class="campo-formulario"><span>Nome *</span><input name="name" maxlength="120" required></label>
                        <label class="campo-formulario"><span>Telefone</span><input name="phone" maxlength="20"></label>
                        <label class="campo-formulario"><span>CPF</span><input name="cpf" maxlength="20"></label>
                        <label class="campo-formulario"><span>Observações</span><textarea name="notes" rows="3" maxlength="500"></textarea></label>
                        <button class="botao-principal" type="submit">Salvar cliente</button>
                    </form>
                </section>
                <section class="painel-operacao">
                    <h2>Clientes cadastrados</h2>
                    <div class="lista-operacao">${dados.customers.length ? dados.customers.map((cliente) => `
                        <article class="linha-operacao">
                            <div><strong>${escapar(cliente.name)}</strong><span>${escapar(cliente.phone || "Sem telefone")}</span></div>
                            <strong>${moeda(cliente.cashback)}</strong>
                        </article>`).join("") : '<div class="estado-operacao">Nenhum cliente cadastrado.</div>'}</div>
                </section>
            </div>`;
    }

    function renderizarOrcamentos() {
        return `
            <div class="grade-operacoes">
                <section class="painel-operacao">
                    <h2>Novo orçamento</h2>
                    <form id="form-orcamento" class="formulario-operacao">
                        <label class="campo-formulario"><span>Cliente</span><input name="customerName" maxlength="120"></label>
                        <label class="campo-formulario"><span>Telefone</span><input name="customerPhone" maxlength="20"></label>
                        <label class="campo-formulario"><span>Descrição dos itens *</span><textarea name="items" rows="4" placeholder="Ex.: 2x Vela branca — R$ 25,00" required></textarea></label>
                        <label class="campo-formulario"><span>Desconto (R$)</span><input name="discount" type="number" min="0" step="0.01" value="0"></label>
                        <label class="campo-formulario"><span>Validade</span><input name="validUntil" type="date"></label>
                        <label class="campo-formulario"><span>Observações</span><textarea name="notes" rows="2" maxlength="500"></textarea></label>
                        <button class="botao-principal" type="submit">Salvar orçamento</button>
                    </form>
                </section>
                <section class="painel-operacao">
                    <h2>Orçamentos</h2>
                    <div class="lista-operacao">${dados.quotes.length ? dados.quotes.map((orcamento) => `
                        <article class="linha-operacao">
                            <div><strong>${escapar(orcamento.number)}</strong><span>${escapar(orcamento.customerName || "Cliente avulso")} · ${escapar(orcamento.status)}</span></div>
                            <strong>${moeda(orcamento.total)}</strong>
                        </article>`).join("") : '<div class="estado-operacao">Nenhum orçamento registrado.</div>'}</div>
                </section>
            </div>`;
    }

    function renderizarFiado() {
        return `
            <div class="grade-operacoes">
                <section class="painel-operacao">
                    <h2>Nova conta fiado</h2>
                    <form id="form-novo-fiado" class="formulario-operacao">
                        <label class="campo-formulario"><span>Cliente *</span><select name="customerId" required>${dados.customers.map((cliente) => `<option value="${escapar(cliente.id)}">${escapar(cliente.name)}</option>`).join("")}</select></label>
                        <label class="campo-formulario"><span>Descrição</span><input name="description" maxlength="200"></label>
                        <label class="campo-formulario"><span>Valor total *</span><input name="total" type="number" min="0.01" step="0.01" required></label>
                        <label class="campo-formulario"><span>Vencimento *</span><input name="dueDate" type="date" required></label>
                        <button class="botao-secundario" type="submit" ${dados.customers.length ? "" : "disabled"}>Criar conta</button>
                    </form>
                    <h2>Receber fiado</h2>
                    <form id="form-fiado" class="formulario-operacao">
                        <label class="campo-formulario"><span>Conta</span><select name="fiadoId" required>${dados.fiados.map((fiado) => `<option value="${escapar(fiado.id)}">${escapar(fiado.customerName)} · ${moeda(fiado.total - fiado.paid)}</option>`).join("")}</select></label>
                        <label class="campo-formulario"><span>Valor recebido *</span><input name="amount" type="number" min="0.01" step="0.01" required></label>
                        <label class="campo-formulario"><span>Forma de pagamento</span><select name="method"><option value="cash">Dinheiro</option><option value="pix">Pix</option><option value="debit">Débito</option><option value="credit">Crédito</option><option value="transfer">Transferência</option></select></label>
                        <button class="botao-principal" type="submit" ${dados.fiados.length ? "" : "disabled"}>Registrar recebimento</button>
                    </form>
                </section>
                <section class="painel-operacao">
                    <h2>Contas em aberto</h2>
                    <div class="lista-operacao">${dados.fiados.filter((fiado) => fiado.status !== "pago").length ? dados.fiados.filter((fiado) => fiado.status !== "pago").map((fiado) => `
                        <article class="linha-operacao">
                            <div><strong>${escapar(fiado.customerName)}</strong><span>Vence em ${escapar(fiado.dueDate || "-")}</span></div>
                            <strong>${moeda(fiado.total - fiado.paid)}</strong>
                        </article>`).join("") : '<div class="estado-operacao">Nenhuma conta pendente.</div>'}</div>
                </section>
            </div>`;
    }

    function renderizarCashback() {
        return `
            <div class="grade-operacoes">
                <section class="painel-operacao">
                    <h2>Ajuste manual</h2>
                    <form id="form-cashback" class="formulario-operacao">
                        <label class="campo-formulario"><span>Cliente *</span><select name="customerId" required>${dados.customers.map((cliente) => `<option value="${escapar(cliente.id)}">${escapar(cliente.name)} · ${moeda(cliente.cashback)}</option>`).join("")}</select></label>
                        <label class="campo-formulario"><span>Valor (+ ganho / − resgate) *</span><input name="amount" type="number" step="0.01" required></label>
                        <label class="campo-formulario"><span>Observação</span><input name="note" maxlength="200"></label>
                        <button class="botao-principal" type="submit" ${dados.customers.length ? "" : "disabled"}>Aplicar ajuste</button>
                    </form>
                </section>
                <section class="painel-operacao">
                    <h2>Extrato</h2>
                    <div class="lista-operacao">${dados.cashbackLedger.length ? dados.cashbackLedger.map((registro) => `
                        <article class="linha-operacao">
                            <div><strong>${escapar(registro.customerName)}</strong><span>${escapar(registro.note)} · ${data(registro.createdAt)}</span></div>
                            <strong>${registro.type === "resgate" ? "-" : "+"}${moeda(registro.amount)}</strong>
                        </article>`).join("") : '<div class="estado-operacao">Nenhum movimento de cashback.</div>'}</div>
                </section>
            </div>`;
    }

    function renderizarCompras() {
        return `
            <div class="grade-operacoes">
                <section class="painel-operacao">
                    <h2>Registrar compra</h2>
                    <form id="form-compra" class="formulario-operacao">
                        <label class="campo-formulario"><span>Fornecedor</span><input name="supplier" maxlength="120"></label>
                        <label class="campo-formulario"><span>Descrição do item *</span><input name="description" maxlength="160" required></label>
                        <label class="campo-formulario"><span>Quantidade *</span><input name="quantity" type="number" min="0.001" step="any" value="1" required></label>
                        <label class="campo-formulario"><span>Custo unitário *</span><input name="unitCost" type="number" min="0" step="0.01" required></label>
                        <label class="campo-formulario"><span>Pagamento</span><select name="paymentMethod"><option value="cash">Dinheiro</option><option value="pix">Pix</option><option value="credit">Cartão de crédito</option><option value="transfer">Transferência</option><option value="other">Outro</option></select></label>
                        <button class="botao-principal" type="submit">Registrar compra</button>
                    </form>
                </section>
                <section class="painel-operacao">
                    <h2>Compras registradas</h2>
                    <div class="lista-operacao">${dados.purchases.length ? dados.purchases.map((compra) => `
                        <article class="linha-operacao">
                            <div><strong>${escapar(compra.supplier || "Fornecedor não informado")}</strong><span>${data(compra.createdAt)}</span></div>
                            <strong>${moeda(compra.total)}</strong>
                        </article>`).join("") : '<div class="estado-operacao">Nenhuma compra registrada.</div>'}</div>
                </section>
            </div>`;
    }

    function renderizarCaixa() {
        const aberta = dados.cashSessions.find((sessao) => !sessao.closedAt);
        return `
            <div class="grade-operacoes">
                <section class="painel-operacao">
                    <h2>${aberta ? "Movimentar caixa" : "Abrir caixa"}</h2>
                    <form id="form-caixa" class="formulario-operacao">
                        ${aberta ? `
                            <label class="campo-formulario"><span>Tipo</span><select name="type"><option value="suprimento">Suprimento</option><option value="sangria">Sangria</option></select></label>
                            <label class="campo-formulario"><span>Valor *</span><input name="amount" type="number" min="0.01" step="0.01" required></label>
                            <label class="campo-formulario"><span>Observação</span><input name="note" maxlength="200"></label>
                            <button class="botao-principal" type="submit">Registrar movimentação</button>
                        ` : `
                            <label class="campo-formulario"><span>Saldo inicial *</span><input name="amount" type="number" min="0" step="0.01" value="0" required></label>
                            <button class="botao-principal" type="submit">Abrir caixa</button>
                        `}
                    </form>
                    ${aberta ? `<form id="form-fechar-caixa" class="formulario-operacao"><h3>Fechamento</h3><label class="campo-formulario"><span>Valor contado *</span><input name="closingAmount" type="number" min="0" step="0.01" required></label><label class="campo-formulario"><span>Observação</span><input name="note" maxlength="200"></label><button class="botao-secundario" type="submit">Fechar caixa</button></form>` : ""}
                </section>
                <section class="painel-operacao">
                    <h2>Movimentações</h2>
                    <div class="lista-operacao">${dados.cashMovements.length ? dados.cashMovements.slice(0, 20).map((movimento) => `
                        <article class="linha-operacao">
                            <div><strong>${escapar(movimento.note || movimento.type)}</strong><span>${data(movimento.createdAt)}</span></div>
                            <strong>${movimento.direction === "saida" ? "-" : "+"}${moeda(movimento.amount)}</strong>
                        </article>`).join("") : '<div class="estado-operacao">Nenhuma movimentação.</div>'}</div>
                </section>
            </div>`;
    }

    function renderizarPlanilhas() {
        return `
            <div class="grade-operacoes grade-operacoes-planilhas">
                <section class="painel-operacao">
                    <h2>Exportar dados operacionais</h2>
                    <p>Baixe registros separados em CSV. Os dados são gerados a partir do banco atual.</p>
                    <div class="acoes-planilhas">
                        <button class="botao-secundario" type="button" data-exportar="customers">Clientes CSV</button>
                        <button class="botao-secundario" type="button" data-exportar="quotes">Orçamentos CSV</button>
                        <button class="botao-secundario" type="button" data-exportar="fiados">Fiado CSV</button>
                        <button class="botao-secundario" type="button" data-exportar="purchases">Compras CSV</button>
                        <button class="botao-secundario" type="button" data-exportar="cashMovements">Caixa CSV</button>
                        <button class="botao-secundario" type="button" data-exportar="json">Backup operacional JSON</button>
                    </div>
                </section>
            </div>`;
    }

    function vincularAba() {
        const formCliente = raiz.querySelector("#form-cliente");
        if (formCliente) formCliente.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            try {
                await window.ServicoOperacional.salvarCliente(Object.fromEntries(new FormData(formCliente)));
                mensagem("Cliente salvo com sucesso.", "sucesso");
                await carregar();
                renderizarAba();
            } catch (erro) { mensagem(erro.message, "erro"); }
        });

        const formOrcamento = raiz.querySelector("#form-orcamento");
        if (formOrcamento) formOrcamento.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            const campos = Object.fromEntries(new FormData(formOrcamento));
            const linhas = campos.items.split(/\n|;/).map((linha) => linha.trim()).filter(Boolean);
            const itens = linhas.map((linha, indice) => {
                const preco = /R\$\s*(\d+[,.]\d{2}|\d+)/i.exec(linha);
                const quantidade = /^(\d+(?:[,.]\d+)?)\s*x\s*/i.exec(linha);
                return {
                    productId: "",
                    name: linha.replace(/^(\d+(?:[,.]\d+)?)\s*x\s*/i, "").replace(/\s*[—–-]\s*R\$\s*\d+(?:[,.]\d{2})?.*$/i, "").trim(),
                    quantity: quantidade ? Number(quantidade[1].replace(",", ".")) : 1,
                    unitPrice: preco ? Number(preco[1].replace(",", ".")) : 0
                };
            }).filter((item) => item.name);
            try {
                await window.ServicoOperacional.salvarOrcamento({ ...campos, items: itens, customerPhone: campos.customerPhone });
                mensagem("Orçamento salvo com sucesso.", "sucesso");
                await carregar();
                renderizarAba();
            } catch (erro) { mensagem(erro.message, "erro"); }
        });

        const formFiado = raiz.querySelector("#form-fiado");
        if (formFiado) formFiado.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            const campos = Object.fromEntries(new FormData(formFiado));
            try {
                await window.ServicoOperacional.registrarRecebimentoFiado(campos.fiadoId, campos.amount, campos.method);
                mensagem("Recebimento registrado.", "sucesso");
                await carregar();
                renderizarAba();
            } catch (erro) { mensagem(erro.message, "erro"); }
        });

        const formNovoFiado = raiz.querySelector("#form-novo-fiado");
        if (formNovoFiado) formNovoFiado.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            const campos = Object.fromEntries(new FormData(formNovoFiado));
            try {
                await window.ServicoOperacional.criarFiado(campos);
                mensagem("Conta fiado criada.", "sucesso");
                await carregar();
                renderizarAba();
            } catch (erro) { mensagem(erro.message, "erro"); }
        });

        const formCashback = raiz.querySelector("#form-cashback");
        if (formCashback) formCashback.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            const campos = Object.fromEntries(new FormData(formCashback));
            try {
                await window.ServicoOperacional.ajustarCashback(campos.customerId, campos.amount, campos.note);
                mensagem("Cashback atualizado.", "sucesso");
                await carregar();
                renderizarAba();
            } catch (erro) { mensagem(erro.message, "erro"); }
        });

        const formCompra = raiz.querySelector("#form-compra");
        if (formCompra) formCompra.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            const campos = Object.fromEntries(new FormData(formCompra));
            try {
                await window.ServicoOperacional.salvarCompra({
                    supplier: campos.supplier,
                    paymentMethod: campos.paymentMethod,
                    items: [{ productId: "", description: campos.description, quantity: campos.quantity, unitCost: campos.unitCost }]
                });
                mensagem("Compra registrada.", "sucesso");
                await carregar();
                renderizarAba();
            } catch (erro) { mensagem(erro.message, "erro"); }
        });

        const formCaixa = raiz.querySelector("#form-caixa");
        if (formCaixa) formCaixa.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            const campos = Object.fromEntries(new FormData(formCaixa));
            try {
                if (!dados.cashSessions.find((sessao) => !sessao.closedAt)) await window.ServicoOperacional.abrirCaixa(campos.amount);
                else await window.ServicoOperacional.registrarMovimentoCaixa({
                    type: campos.type,
                    direction: campos.type === "sangria" ? "saida" : "entrada",
                    amount: campos.amount,
                    method: "cash",
                    note: campos.note
                });
                mensagem("Caixa atualizado.", "sucesso");
                await carregar();
                renderizarAba();
            } catch (erro) { mensagem(erro.message, "erro"); }
        });

        const formFecharCaixa = raiz.querySelector("#form-fechar-caixa");
        if (formFecharCaixa) formFecharCaixa.addEventListener("submit", async (evento) => {
            evento.preventDefault();
            const campos = Object.fromEntries(new FormData(formFecharCaixa));
            try {
                const sessao = await window.ServicoOperacional.fecharCaixa(campos.closingAmount, campos.note);
                mensagem(`Caixa fechado. Diferença: ${moeda(sessao.difference)}.`, "sucesso");
                await carregar();
                renderizarAba();
            } catch (erro) { mensagem(erro.message, "erro"); }
        });

        raiz.querySelectorAll("[data-exportar]").forEach((botao) => {
            botao.addEventListener("click", () => exportar(botao.dataset.exportar));
        });
    }

    function exportar(tipo) {
        let registros;
        if (tipo === "json") {
            registros = dados;
        } else {
            registros = dados[tipo] || [];
        }
        let conteudo;
        let nome;
        let tipoArquivo;
        if (tipo === "json") {
            conteudo = JSON.stringify({ format: "tellus-operacoes", exportedAt: new Date().toISOString(), data: registros }, null, 2);
            nome = "operacoes-tellus.json";
            tipoArquivo = "application/json";
        } else {
            if (registros.length === 0) {
                mensagem("Não há registros para exportar.", "aviso");
                return;
            }
            const cabecalhos = Object.keys(registros[0]);
            const linhas = registros.map((registro) => cabecalhos.map((chave) => `"${String(registro[chave] ?? "").replace(/"/g, '""')}"`).join(";"));
            conteudo = `\uFEFF${cabecalhos.join(";")}\n${linhas.join("\n")}`;
            nome = `${tipo}-tellus.csv`;
            tipoArquivo = "text/csv;charset=utf-8";
        }
        const url = URL.createObjectURL(new Blob([conteudo], { type: tipoArquivo }));
        const link = document.createElement("a");
        link.href = url;
        link.download = nome;
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        mensagem("Arquivo exportado.", "sucesso");
    }

    function mensagem(texto, tipo) {
        const elemento = raiz.querySelector("#mensagem-operacoes");
        elemento.textContent = texto;
        elemento.className = `mensagem-operacoes mensagem-operacoes-${tipo}`;
    }

    async function carregar() {
        const nomes = ["customers", "quotes", "fiados", "cashbackLedger", "purchases", "cashSessions", "cashMovements"];
        await Promise.all(nomes.map(async (nome) => {
            dados[nome] = await window.ServicoOperacional.listar(nome);
        }));
    }

    async function montar(conteiner) {
        raiz = conteiner;
        montarEstrutura();
        try {
            await carregar();
        } catch (erro) {
            mensagem(erro.message || "Não foi possível carregar os dados operacionais.", "erro");
        }
        renderizarAba();
    }

    function desmontar() {
        raiz = undefined;
    }

    return { montar, desmontar };
})();
