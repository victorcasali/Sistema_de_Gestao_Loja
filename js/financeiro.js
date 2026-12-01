window.TelaFinanceiro = (() => {
    let raiz;

    function escaparHTML(valor) {
        const elemento = document.createElement("span");
        elemento.textContent = String(valor ?? "");
        return elemento.innerHTML;
    }

    function formatarMoeda(valor) {
        return new Intl.NumberFormat("pt-BR", {
            style: "currency",
            currency: "BRL"
        }).format(Number(valor) || 0);
    }

    function obterDataLocal(data) {
        const ano = data.getFullYear();
        const mes = String(data.getMonth() + 1).padStart(2, "0");
        const dia = String(data.getDate()).padStart(2, "0");
        return `${ano}-${mes}-${dia}`;
    }

    function formatarData(valor) {
        return new Intl.DateTimeFormat("pt-BR").format(new Date(valor));
    }

    function mostrarMensagem(mensagem, tipo) {
        const elemento = raiz.querySelector("#mensagem-financeira");
        elemento.textContent = mensagem || "";
        elemento.className = mensagem
            ? `mensagem-financeira mensagem-financeira-${tipo}`
            : "mensagem-financeira";
    }

    function montarEstrutura() {
        const hoje = new Date();
        const primeiroDia = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
        const categorias = window.ServicoFinanceiro.obterCategorias();

        raiz.innerHTML = `
            <section class="cabecalho-pagina">
                <div>
                    <p class="rotulo-superior">CONTROLE DA LOJA</p>
                    <h1>Financeiro</h1>
                    <p class="descricao-pagina">Acompanhe vendas, custos e despesas no período escolhido.</p>
                </div>
            </section>

            <section class="painel-financeiro painel-periodo-financeiro" aria-labelledby="titulo-periodo-financeiro">
                <div class="cabecalho-secao-financeira">
                    <div>
                        <h2 id="titulo-periodo-financeiro">Período de consulta</h2>
                        <p>Os indicadores consideram as vendas concluídas e as despesas lançadas entre essas datas.</p>
                    </div>
                </div>
                <form id="formulario-periodo-financeiro" class="formulario-periodo-financeiro">
                    <label class="campo-formulario">
                        <span>Data inicial</span>
                        <input id="periodo-inicio" name="inicio" type="date" value="${obterDataLocal(primeiroDia)}" required>
                    </label>
                    <label class="campo-formulario">
                        <span>Data final</span>
                        <input id="periodo-fim" name="fim" type="date" value="${obterDataLocal(hoje)}" required>
                    </label>
                    <button class="botao-secundario" type="submit">Atualizar período</button>
                </form>
            </section>

            <section class="grade-indicadores-financeiros" aria-label="Resumo financeiro do período">
                <article class="cartao-financeiro cartao-faturamento">
                    <span class="rotulo-indicador-financeiro">Faturamento</span>
                    <strong id="valor-faturamento">R$ 0,00</strong>
                    <small id="detalhe-faturamento">Total final das vendas, após descontos.</small>
                </article>
                <article class="cartao-financeiro cartao-custo">
                    <span class="rotulo-indicador-financeiro">Custo dos produtos vendidos</span>
                    <strong id="valor-custo-mercadorias">R$ 0,00</strong>
                    <small>Quantidade vendida × custo unitário.</small>
                </article>
                <article class="cartao-financeiro cartao-lucro">
                    <span class="rotulo-indicador-financeiro">Lucro bruto estimado</span>
                    <strong id="valor-lucro-bruto">R$ 0,00</strong>
                    <small>Faturamento − custo dos produtos vendidos.</small>
                </article>
                <article class="cartao-financeiro cartao-despesas-totais">
                    <span class="rotulo-indicador-financeiro">Total de despesas registradas</span>
                    <strong id="valor-despesas-totais">R$ 0,00</strong>
                    <small>Inclui compras de mercadorias, exibidas separadamente.</small>
                </article>
                <article class="cartao-financeiro cartao-despesas">
                    <span class="rotulo-indicador-financeiro">Despesas operacionais</span>
                    <strong id="valor-despesas-operacionais">R$ 0,00</strong>
                    <small id="detalhe-despesas-operacionais">Despesas do período, sem compras de mercadoria.</small>
                </article>
                <article class="cartao-financeiro cartao-resultado">
                    <span class="rotulo-indicador-financeiro">Resultado operacional estimado</span>
                    <strong id="valor-resultado-operacional">R$ 0,00</strong>
                    <small>Lucro bruto estimado − despesas operacionais.</small>
                </article>
            </section>

            <p id="aviso-custos-antigos" class="aviso-financeiro" hidden></p>
            <p id="aviso-custo-indisponivel" class="aviso-financeiro aviso-financeiro-erro" hidden></p>

            <section class="painel-financeiro painel-despesas-informativas" aria-label="Compras de mercadorias">
                <strong>Compras de mercadorias no período: <span id="valor-compras-mercadorias">R$ 0,00</span></strong>
                <p>Este valor é informativo e não é subtraído novamente do resultado operacional. O custo é considerado quando os produtos são vendidos.</p>
            </section>

            <div class="disposicao-financeira">
                <section class="painel-financeiro painel-formulario-despesa" aria-labelledby="titulo-formulario-despesa">
                    <div class="cabecalho-secao-financeira">
                        <div>
                            <h2 id="titulo-formulario-despesa">Registrar despesa</h2>
                            <p>Registre os gastos da loja para acompanhar o resultado do período.</p>
                        </div>
                    </div>
                    <form id="formulario-despesa" novalidate>
                        <label class="campo-formulario">
                            <span>Data <b aria-hidden="true">*</b></span>
                            <input name="data" type="date" value="${obterDataLocal(hoje)}" required>
                        </label>
                        <label class="campo-formulario">
                            <span>Descrição <b aria-hidden="true">*</b></span>
                            <input name="descricao" type="text" maxlength="160" placeholder="Ex.: Conta de energia" required>
                        </label>
                        <label class="campo-formulario">
                            <span>Categoria <b aria-hidden="true">*</b></span>
                            <select name="categoria" required>
                                <option value="">Selecione uma categoria</option>
                                ${categorias.map((categoria) => `
                                    <option value="${escaparHTML(categoria.valor)}">${escaparHTML(categoria.nome)}</option>
                                `).join("")}
                            </select>
                        </label>
                        <label class="campo-formulario">
                            <span>Valor <b aria-hidden="true">*</b></span>
                            <input name="valor" type="number" min="0.01" step="0.01" placeholder="0,00" required>
                        </label>
                        <p id="mensagem-formulario-despesa" class="mensagem-formulario" role="alert"></p>
                        <button class="botao-principal botao-salvar-despesa" type="submit">Salvar despesa</button>
                    </form>
                </section>

                <section class="painel-financeiro painel-historico-despesas" aria-labelledby="titulo-historico-despesas">
                    <div class="cabecalho-secao-financeira">
                        <div>
                            <h2 id="titulo-historico-despesas">Despesas do período</h2>
                            <p id="quantidade-despesas">Nenhuma despesa neste período.</p>
                        </div>
                    </div>
                    <div id="lista-despesas" aria-live="polite"></div>
                </section>
            </div>

            <section class="painel-financeiro explicacao-financeira" aria-labelledby="titulo-calculos-financeiros">
                <h2 id="titulo-calculos-financeiros">Como os valores são calculados</h2>
                <p><strong>Faturamento:</strong> soma do total final das vendas concluídas, já considerando descontos.</p>
                <p><strong>Lucro bruto estimado:</strong> faturamento menos o custo de aquisição das quantidades vendidas.</p>
                <p><strong>Resultado operacional estimado:</strong> lucro bruto menos despesas operacionais. Compras de mercadorias ficam fora dessa subtração para evitar contagem duplicada.</p>
            </section>
            <div id="mensagem-financeira" class="mensagem-financeira" role="status"></div>
            <footer class="rodape-pagina">Os cálculos usam os registros de vendas, produtos e despesas deste dispositivo.</footer>
        `;

        vincularEventos();
    }

    function exibirDespesas(despesas) {
        const lista = raiz.querySelector("#lista-despesas");
        raiz.querySelector("#quantidade-despesas").textContent = despesas.length
            ? `${despesas.length} ${despesas.length === 1 ? "despesa registrada" : "despesas registradas"} neste período.`
            : "Nenhuma despesa neste período.";

        if (despesas.length === 0) {
            lista.innerHTML = `
                <div class="estado-vazio-financeiro">
                    <strong>Nenhuma despesa encontrada</strong>
                    <span>As despesas registradas para o período aparecerão aqui.</span>
                </div>
            `;
            return;
        }

        lista.innerHTML = `
            <div class="area-tabela-despesas">
                <table class="tabela-despesas">
                    <thead>
                        <tr><th>Data</th><th>Descrição e categoria</th><th>Valor</th></tr>
                    </thead>
                    <tbody>
                        ${despesas.map((despesa) => `
                            <tr>
                                <td class="data-despesa">${escaparHTML(formatarData(despesa.data))}</td>
                                <td>
                                    <strong>${escaparHTML(despesa.descricao)}</strong>
                                    <small>${escaparHTML(despesa.nomeCategoria)}</small>
                                </td>
                                <td class="valor-despesa">${formatarMoeda(despesa.valor)}</td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        `;
    }

    function exibirResumo(dados) {
        raiz.querySelector("#valor-faturamento").textContent = formatarMoeda(dados.faturamento);
        raiz.querySelector("#detalhe-faturamento").textContent = `${dados.quantidadeVendas} ${dados.quantidadeVendas === 1 ? "venda concluída" : "vendas concluídas"} no período.`;
        raiz.querySelector("#valor-custo-mercadorias").textContent = formatarMoeda(dados.custoMercadoriasVendidas);
        raiz.querySelector("#valor-lucro-bruto").textContent = dados.lucroBrutoEstimado === null
            ? "Indisponível"
            : formatarMoeda(dados.lucroBrutoEstimado);
        raiz.querySelector("#valor-despesas-totais").textContent = formatarMoeda(dados.despesasTotais);
        raiz.querySelector("#valor-despesas-operacionais").textContent = formatarMoeda(dados.despesasOperacionais);
        raiz.querySelector("#detalhe-despesas-operacionais").textContent = `${dados.quantidadeDespesas} ${dados.quantidadeDespesas === 1 ? "despesa registrada" : "despesas registradas"}; compras de mercadoria são informativas.`;
        raiz.querySelector("#valor-resultado-operacional").textContent = dados.resultadoOperacionalEstimado === null
            ? "Indisponível"
            : formatarMoeda(dados.resultadoOperacionalEstimado);
        raiz.querySelector("#valor-compras-mercadorias").textContent = formatarMoeda(dados.comprasMercadoria);

        const avisoCustosAntigos = raiz.querySelector("#aviso-custos-antigos");
        avisoCustosAntigos.hidden = !dados.usaCustoAtual;
        avisoCustosAntigos.textContent = dados.usaCustoAtual
            ? "Algumas vendas anteriores ao registro do custo na venda usam o custo atual do cadastro. O lucro desses registros é uma estimativa."
            : "";

        const avisoCustoIndisponivel = raiz.querySelector("#aviso-custo-indisponivel");
        avisoCustoIndisponivel.hidden = dados.custosIndisponiveis === 0;
        avisoCustoIndisponivel.textContent = dados.custosIndisponiveis > 0
            ? `Não foi possível estimar o custo de ${dados.custosIndisponiveis} item(ns) vendido(s). O lucro bruto e o resultado operacional foram ocultados para não apresentar um valor incorreto.`
            : "";

        exibirDespesas(dados.despesas);
    }

    async function atualizarPeriodo() {
        const dataInicial = raiz.querySelector("#periodo-inicio").value;
        const dataFinal = raiz.querySelector("#periodo-fim").value;
        const botao = raiz.querySelector("#formulario-periodo-financeiro button[type='submit']");
        botao.disabled = true;
        mostrarMensagem("", "");

        try {
            const dados = await window.ServicoFinanceiro.resumirPeriodo(dataInicial, dataFinal);
            exibirResumo(dados);
            return true;
        } catch (erro) {
            mostrarMensagem(erro.message || "Não foi possível consultar o período financeiro.", "erro");
            return false;
        } finally {
            botao.disabled = false;
        }
    }

    async function salvarDespesa(evento) {
        evento.preventDefault();
        const formulario = evento.target;
        if (!formulario.reportValidity()) {
            const campoInvalido = Array.from(formulario.querySelectorAll("input, select"))
                .find((campo) => !campo.checkValidity());
            if (campoInvalido) {
                campoInvalido.focus();
            }
            return;
        }

        const botao = formulario.querySelector("[type='submit']");
        botao.disabled = true;
        formulario.querySelector("#mensagem-formulario-despesa").textContent = "";
        formulario.querySelector("#mensagem-formulario-despesa").className = "mensagem-formulario";

        try {
            const despesa = await window.ServicoFinanceiro.registrarDespesa({
                data: formulario.elements.data.value,
                descricao: formulario.elements.descricao.value,
                categoria: formulario.elements.categoria.value,
                valor: formulario.elements.valor.value
            });
            formulario.elements.descricao.value = "";
            formulario.elements.categoria.value = "";
            formulario.elements.valor.value = "";
            const atualizado = await atualizarPeriodo();
            mostrarMensagem(
                atualizado
                    ? `Despesa de ${formatarMoeda(despesa.amount)} registrada.`
                    : "A despesa foi registrada, mas não foi possível atualizar o resumo."
                    + " Recarregue o módulo Financeiro para conferir.",
                atualizado ? "sucesso" : "erro"
            );
        } catch (erro) {
            const mensagem = formulario.querySelector("#mensagem-formulario-despesa");
            mensagem.textContent = erro.message || "Não foi possível registrar a despesa.";
            mensagem.className = "mensagem-formulario mensagem-formulario-erro";
        } finally {
            botao.disabled = false;
        }
    }

    function vincularEventos() {
        raiz.querySelector("#formulario-periodo-financeiro").addEventListener("submit", (evento) => {
            evento.preventDefault();
            atualizarPeriodo();
        });
        raiz.querySelector("#formulario-despesa").addEventListener("submit", salvarDespesa);
    }

    async function montar(conteiner) {
        raiz = conteiner;
        montarEstrutura();
        await atualizarPeriodo();
    }

    function desmontar() {
        raiz = undefined;
    }

    return { montar, desmontar };
})();

