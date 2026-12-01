window.TelaPainel = (() => {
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

    function exibirVendasHoje(dados) {
        const lista = raiz.querySelector("#lista-vendas-hoje");
        if (dados.vendasRecentesHoje.length === 0) {
            lista.className = "estado-vazio";
            lista.innerHTML = `
                <span class="icone-vazio" aria-hidden="true">↗</span>
                <strong>Nenhuma venda registrada hoje</strong>
                <span>Quando uma venda for concluída, ela aparecerá aqui.</span>
            `;
            return;
        }

        lista.className = "lista-vendas-painel";
        lista.innerHTML = dados.vendasRecentesHoje.map((venda) => `
            <div class="item-venda-painel">
                <span><strong>${escaparHTML(venda.cliente)}</strong><small>${escaparHTML(venda.hora)}</small></span>
                <strong>${formatarMoeda(venda.total)}</strong>
            </div>
        `).join("");
    }

    function exibirAlertasEstoque(alertas) {
        const lista = raiz.querySelector("#lista-alertas-painel");
        raiz.querySelector("#contagem-alertas-painel").textContent = `${alertas.length} ${alertas.length === 1 ? "item" : "itens"}`;

        if (alertas.length === 0) {
            lista.className = "estoque-vazio";
            lista.innerHTML = `
                <span class="ilustracao-estoque" aria-hidden="true">✓</span>
                <strong>Nenhum item no mínimo ou abaixo dele</strong>
                <span>Os alertas consideram o estoque mínimo cadastrado em cada variação.</span>
            `;
            return;
        }

        lista.className = "lista-alertas-painel";
        lista.innerHTML = alertas.map((item) => `
            <div class="item-alerta-painel">
                <span class="icone-alerta-painel" aria-hidden="true">!</span>
                <span><strong>${escaparHTML(item.productName)} — ${escaparHTML(item.variationName)}</strong><small>${item.belowMinimum ? "Abaixo do mínimo" : "No mínimo"} · ${Number(item.stock)} ${escaparHTML(item.unit)} disponíveis; mínimo ${Number(item.minimumStock)} ${escaparHTML(item.unit)}</small></span>
            </div>
        `).join("");
    }

    function exibirIndicadores(dados) {
        raiz.querySelector("#valor-vendas-hoje").textContent = formatarMoeda(dados.faturamentoHoje);
        raiz.querySelector("#detalhe-vendas-hoje").textContent = `${dados.quantidadeVendasHoje} ${dados.quantidadeVendasHoje === 1 ? "venda concluída" : "vendas concluídas"} hoje.`;
        raiz.querySelector("#valor-faturamento-mes").textContent = formatarMoeda(dados.faturamentoMes);
        raiz.querySelector("#detalhe-faturamento-mes").textContent = `${dados.quantidadeVendasMes} ${dados.quantidadeVendasMes === 1 ? "venda concluída" : "vendas concluídas"} neste mês.`;
        raiz.querySelector("#valor-despesas-mes").textContent = formatarMoeda(dados.despesasMes);
        raiz.querySelector("#detalhe-despesas-mes").textContent = `Operacionais: ${formatarMoeda(dados.despesasOperacionaisMes)}; compras informativas: ${formatarMoeda(dados.comprasMercadoriaMes)}.`;

        const lucro = raiz.querySelector("#valor-lucro-bruto-mes");
        const detalheLucro = raiz.querySelector("#detalhe-lucro-bruto-mes");
        if (dados.lucroBrutoEstimado === null) {
            lucro.textContent = "Indisponível";
            detalheLucro.textContent = `Não foi possível apurar o custo de ${dados.custosIndisponiveis} item(ns) vendido(s).`;
        } else {
            lucro.textContent = formatarMoeda(dados.lucroBrutoEstimado);
            detalheLucro.textContent = "Faturamento menos custo das unidades vendidas.";
        }

        exibirVendasHoje(dados);
        exibirAlertasEstoque(dados.alertasEstoque);
    }

    function exibirErro(erro) {
        const mensagem = escaparHTML(erro.message || "Não foi possível consultar os dados.");
        [
            "#valor-vendas-hoje",
            "#valor-faturamento-mes",
            "#valor-despesas-mes",
            "#valor-lucro-bruto-mes"
        ].forEach((seletor) => {
            raiz.querySelector(seletor).textContent = "Indisponível";
        });
        raiz.querySelector("#detalhe-vendas-hoje").textContent = mensagem;
        raiz.querySelector("#detalhe-faturamento-mes").textContent = "Não foi possível consultar os registros.";
        raiz.querySelector("#detalhe-despesas-mes").textContent = "Não foi possível consultar os registros.";
        raiz.querySelector("#detalhe-lucro-bruto-mes").textContent = "Não foi possível consultar os registros.";
        raiz.querySelector("#lista-vendas-hoje").innerHTML = `<div class="erro-painel" role="alert">${mensagem}</div>`;
        raiz.querySelector("#contagem-alertas-painel").textContent = "Indisponível";
        raiz.querySelector("#lista-alertas-painel").innerHTML = `<div class="erro-painel" role="alert">${mensagem}</div>`;
    }

    async function montar(conteiner) {
        raiz = conteiner;
        try {
            const dados = await window.ServicoRelatorios.obterIndicadoresPainel();
            if (raiz && raiz.isConnected) {
                exibirIndicadores(dados);
            }
        } catch (erro) {
            if (raiz && raiz.isConnected) {
                exibirErro(erro);
            }
        }
    }

    function desmontar() {
        raiz = undefined;
    }

    return { montar, desmontar };
})();
