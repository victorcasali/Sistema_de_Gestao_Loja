window.TelaConfiguracoes = (() => {
    let raiz;
    let arquivoSelecionado;

    function definirMensagem(mensagem, tipo) {
        if (!raiz || !raiz.isConnected) {
            return;
        }
        const elemento = raiz.querySelector("#mensagem-backup");
        elemento.textContent = mensagem;
        elemento.className = mensagem
            ? `mensagem-backup mensagem-backup-${tipo}`
            : "mensagem-backup";
    }

    function montarEstrutura() {
        raiz.innerHTML = `
            <section class="cabecalho-pagina">
                <div>
                    <p class="rotulo-superior">PREFERÊNCIAS DA LOJA</p>
                    <h1>Configurações</h1>
                    <p class="descricao-pagina">Proteja seus dados com uma cópia de segurança.</p>
                </div>
            </section>

            <section class="painel-backup" aria-labelledby="titulo-backup">
                <div class="cabecalho-secao-backup">
                    <div>
                        <h2 id="titulo-backup">Backup dos dados</h2>
                        <p>Salve uma cópia dos produtos, estoque, vendas, despesas e movimentações em um arquivo JSON.</p>
                    </div>
                </div>
                <div class="acoes-backup">
                    <button id="exportar-backup" class="botao-principal" type="button">Exportar backup JSON</button>
                </div>
                <div class="aviso-backup">
                    <strong>Antes de restaurar</strong>
                    <p>A restauração substitui os dados atuais desta loja pelos dados do arquivo escolhido. Faça um backup do estado atual antes de continuar.</p>
                </div>
                <form id="formulario-restaurar-backup">
                    <label class="campo-formulario">
                        <span>Arquivo de backup JSON</span>
                        <input id="arquivo-backup" type="file" accept=".json,application/json" required>
                    </label>
                    <p id="nome-arquivo-backup" class="ajuda-campo">Nenhum arquivo selecionado.</p>
                    <button id="restaurar-backup" class="botao-secundario" type="submit" disabled>Validar e restaurar backup</button>
                </form>
                <div id="mensagem-backup" class="mensagem-backup" role="status" aria-live="polite"></div>
            </section>
            <footer class="rodape-pagina">Mantenha o arquivo de backup em um local seguro, fora deste dispositivo.</footer>
        `;

        raiz.querySelector("#exportar-backup").addEventListener("click", exportarBackup);
        raiz.querySelector("#arquivo-backup").addEventListener("change", selecionarArquivo);
        raiz.querySelector("#formulario-restaurar-backup").addEventListener("submit", restaurarBackup);
    }

    async function exportarBackup() {
        const botao = raiz.querySelector("#exportar-backup");
        botao.disabled = true;
        definirMensagem("", "");
        try {
            const backup = await window.ServicoBackup.criarBackup();
            const conteudo = JSON.stringify(backup, null, 2);
            const arquivo = new Blob([conteudo], { type: "application/json;charset=utf-8" });
            const endereco = URL.createObjectURL(arquivo);
            const link = document.createElement("a");
            link.href = endereco;
            link.download = `backup-tellus-sistema-${new Date().toISOString().slice(0, 10)}.json`;
            link.click();
            setTimeout(() => URL.revokeObjectURL(endereco), 1000);
            definirMensagem("Backup exportado. Guarde o arquivo em outro local para proteger seus dados.", "sucesso");
        } catch (erro) {
            definirMensagem(erro.message || "Não foi possível exportar o backup.", "erro");
        } finally {
            botao.disabled = false;
        }
    }

    function selecionarArquivo(evento) {
        arquivoSelecionado = evento.target.files && evento.target.files[0];
        raiz.querySelector("#restaurar-backup").disabled = !arquivoSelecionado;
        raiz.querySelector("#nome-arquivo-backup").textContent = arquivoSelecionado
            ? `${arquivoSelecionado.name} (${new Intl.NumberFormat("pt-BR").format(arquivoSelecionado.size)} bytes)`
            : "Nenhum arquivo selecionado.";
        definirMensagem("", "");
    }

    async function restaurarBackup(evento) {
        evento.preventDefault();
        if (!arquivoSelecionado) {
            definirMensagem("Escolha um arquivo JSON antes de restaurar.", "erro");
            return;
        }

        const botao = raiz.querySelector("#restaurar-backup");
        botao.disabled = true;
        definirMensagem("Validando o arquivo…", "aviso");
        try {
            const texto = await arquivoSelecionado.text();
            const dados = await window.ServicoBackup.prepararRestauracao(texto);
            const confirmado = window.confirm(
                "A restauração substituirá os dados atuais desta loja. O que está salvo agora poderá ser perdido. Deseja continuar?"
            );
            if (!confirmado) {
                definirMensagem("Restauração cancelada. Os dados atuais não foram alterados.", "aviso");
                return;
            }

            const totais = await window.BancoDados.restaurarDadosBackup(dados);
            const totalRegistros = Object.values(totais).reduce((soma, quantidade) => soma + quantidade, 0);
            definirMensagem(
                `Backup restaurado: ${totalRegistros} registros carregados. As outras telas consultarão esses dados ao serem abertas.`,
                "sucesso"
            );
            raiz.querySelector("#formulario-restaurar-backup").reset();
            arquivoSelecionado = undefined;
            raiz.querySelector("#nome-arquivo-backup").textContent = "Nenhum arquivo selecionado.";
        } catch (erro) {
            definirMensagem(erro.message || "Não foi possível restaurar este backup. Os dados atuais foram mantidos.", "erro");
        } finally {
            botao.disabled = !arquivoSelecionado;
        }
    }

    function montar(conteiner) {
        raiz = conteiner;
        arquivoSelecionado = undefined;
        montarEstrutura();
    }

    function desmontar() {
        raiz = undefined;
        arquivoSelecionado = undefined;
    }

    return { montar, desmontar };
})();
