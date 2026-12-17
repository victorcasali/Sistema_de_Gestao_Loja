const paginas = {
    dashboard: {
        title: "Dashboard",
        eyebrow: "VISÃO GERAL",
        description: "Acompanhe os principais números da sua loja.",
        message: "O painel será desenvolvido nas próximas etapas."
    },
    produtos: {
        title: "Produtos",
        eyebrow: "CATÁLOGO",
        description: "Organize os produtos oferecidos pela sua loja.",
        message: "O catálogo de produtos será desenvolvido nas próximas etapas."
    },
    estoque: {
        title: "Estoque",
        eyebrow: "ACOMPANHAMENTO",
        description: "Tenha uma visão clara dos itens disponíveis na loja.",
        message: "O controle de estoque será desenvolvido nas próximas etapas."
    },
    vendas: {
        title: "Vendas",
        eyebrow: "ATENDIMENTO",
        description: "Acompanhe as vendas realizadas pela sua loja.",
        message: "A área de vendas será desenvolvida nas próximas etapas."
    },
    financeiro: {
        title: "Financeiro",
        eyebrow: "CONTROLE",
        description: "Visualize as informações financeiras da loja.",
        message: "O controle financeiro será desenvolvido nas próximas etapas."
    },
    relatorios: {
        title: "Relatórios",
        eyebrow: "ANÁLISE",
        description: "Consulte resumos e indicadores da sua loja.",
        message: "Os relatórios serão desenvolvidos nas próximas etapas."
    },
    configuracoes: {
        title: "Configurações",
        eyebrow: "PREFERÊNCIAS",
        description: "Ajuste as informações e preferências do sistema.",
        message: "As configurações serão desenvolvidas nas próximas etapas."
    },
    operacoes: {
        title: "Operações",
        eyebrow: "ATENDIMENTO E CONTROLE",
        description: "Orçamentos, clientes, fiado, cashback, compras e caixa.",
        message: "Centralize os registros operacionais da loja."
    }
};

const pageContent = document.querySelector("#conteudo-pagina");
const breadcrumbCurrent = document.querySelector("#breadcrumb-current");
const dashboardContent = pageContent.innerHTML;
const navigationLinks = document.querySelectorAll(".link-navegacao");
const menuToggle = document.querySelector("#menu-toggle");
const sidebarBackdrop = document.querySelector("#fundo-menu-lateral");
const themeToggle = document.querySelector("#alternar-tema");
const themeMenu = document.querySelector("#menu-temas");
const themeOptions = themeMenu.querySelectorAll("[data-selecionar-tema]");
const themeColor = document.querySelector('meta[name="theme-color"]');

function aplicarTema(tema) {
    const temaAtual = ["padrao", "cigana", "escuro"].includes(tema) ? tema : "padrao";
    const coresTema = {
        padrao: "#56642a",
        cigana: "#C81E1E",
        escuro: "#141813"
    };

    document.documentElement.dataset.tema = temaAtual;
    themeColor.content = coresTema[temaAtual];
    themeOptions.forEach((opcao) => {
        opcao.setAttribute("aria-pressed", String(opcao.dataset.selecionarTema === temaAtual));
    });
}

function definirMenuTemas(aberto) {
    themeMenu.hidden = !aberto;
    themeToggle.setAttribute("aria-expanded", String(aberto));
}

function lerTemaSalvo() {
    try {
        const temaSalvo = window.localStorage.getItem("tellus-sistema-tema");
        if (temaSalvo === "vermelho" || temaSalvo === "cigana") {
            return "cigana";
        }
        return temaSalvo === "escuro" ? "escuro" : "padrao";
    } catch (erro) {
        console.warn("A preferência de cores não pôde ser recuperada.", erro);
        return "padrao";
    }
}

function renderizarPagina(pageKey) {
    const page = paginas[pageKey];

    if (!page) {
        return;
    }

    if (document.querySelector("#products-root")) {
        window.TelaProdutos.desmontar();
    }
    if (document.querySelector("#inventory-root")) {
        window.TelaEstoque.desmontar();
    }
    if (document.querySelector("#sales-root")) {
        window.TelaVendas.desmontar();
    }
    if (document.querySelector("#financeiro-root")) {
        window.TelaFinanceiro.desmontar();
    }
    if (document.querySelector("#dashboard-root")) {
        window.TelaPainel.desmontar();
    }
    if (document.querySelector("#relatorios-root")) {
        window.TelaRelatorios.desmontar();
    }
    if (document.querySelector("#configuracoes-root")) {
        window.TelaConfiguracoes.desmontar();
    }
    if (document.querySelector("#operacoes-root")) {
        window.TelaOperacoes.desmontar();
    }

    navigationLinks.forEach((link) => {
        const isCurrentPage = link.dataset.page === pageKey;
        link.classList.toggle("ativo", isCurrentPage);

        if (isCurrentPage) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });

    breadcrumbCurrent.textContent = page.title;

    if (pageKey === "dashboard") {
        pageContent.innerHTML = dashboardContent;
        atualizarDataTopo();
        window.TelaPainel.montar(document.querySelector("#dashboard-root"));
        atualizarRodape();
        return;
    }

    if (pageKey === "produtos") {
        pageContent.innerHTML = '<div id="products-root"></div>';
        window.TelaProdutos.montar(document.querySelector("#products-root"));
        atualizarRodape();
        return;
    }

    if (pageKey === "estoque") {
        pageContent.innerHTML = '<div id="inventory-root"></div>';
        window.TelaEstoque.montar(document.querySelector("#inventory-root"));
        atualizarRodape();
        return;
    }
    if (pageKey === "vendas") {
        pageContent.innerHTML = '<div id="sales-root"></div>';
        window.TelaVendas.montar(document.querySelector("#sales-root"));
        atualizarRodape();
        return;
    }
    if (pageKey === "financeiro") {
        pageContent.innerHTML = '<div id="financeiro-root"></div>';
        window.TelaFinanceiro.montar(document.querySelector("#financeiro-root"));
        atualizarRodape();
        return;
    }
    if (pageKey === "relatorios") {
        pageContent.innerHTML = '<div id="relatorios-root"></div>';
        window.TelaRelatorios.montar(document.querySelector("#relatorios-root"));
        atualizarRodape();
        return;
    }
    if (pageKey === "configuracoes") {
        pageContent.innerHTML = '<div id="configuracoes-root"></div>';
        window.TelaConfiguracoes.montar(document.querySelector("#configuracoes-root"));
        atualizarRodape();
        return;
    }
    if (pageKey === "operacoes") {
        pageContent.innerHTML = '<div id="operacoes-root"></div>';
        window.TelaOperacoes.montar(document.querySelector("#operacoes-root"));
        atualizarRodape();
        return;
    }

    pageContent.innerHTML = `
        <section class="cabecalho-pagina">
            <div>
                <p class="rotulo-superior">${page.eyebrow}</p>
                <h1>${page.title}</h1>
                <p class="descricao-pagina">${page.description}</p>
            </div>
        </section>
        <section class="secao-reserva" aria-label="${page.title}">
            <span class="icone-reserva" aria-hidden="true">✦</span>
            <h2>Em breve</h2>
            <p>${page.message} Por enquanto, esta tela é apenas uma prévia visual.</p>
        </section>
        <footer class="rodape-pagina">Feito para simplificar o dia a dia da sua loja.</footer>
    `;

    atualizarDataTopo();
    atualizarRodape();
    window.TelaPainel.montar(document.querySelector("#dashboard-root"));
}

function atualizarRodape() {
    const textoRodape = `© ${new Date().getFullYear()} Tellus Sistema. Todos os direitos reservados. Desenvolvido por Victor Casali.`;
    document.querySelectorAll(".rodape-pagina").forEach((rodape) => {
        rodape.textContent = textoRodape;
    });
}

function atualizarDataTopo() {
    const dataAtual = document.querySelector("#data-atual");

    if (dataAtual) {
        dataAtual.textContent = new Intl.DateTimeFormat("pt-BR", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric"
        }).format(new Date());
    }
}

function definirMenuLateralAberto(isOpen) {
    document.body.classList.toggle("menu-lateral-aberto", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
}

navigationLinks.forEach((link) => {
    link.addEventListener("click", () => {
        renderizarPagina(link.dataset.page);
        definirMenuLateralAberto(false);
    });
});

document.querySelector("[data-page-link='dashboard']").addEventListener("click", (event) => {
    event.preventDefault();
    renderizarPagina("dashboard");
    definirMenuLateralAberto(false);
});

menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    definirMenuLateralAberto(!isOpen);
});

sidebarBackdrop.addEventListener("click", () => definirMenuLateralAberto(false));

themeToggle.addEventListener("click", () => {
    definirMenuTemas(themeMenu.hidden);
});

themeOptions.forEach((opcao) => {
    opcao.addEventListener("click", () => {
        const tema = opcao.dataset.selecionarTema;
        aplicarTema(tema);
        definirMenuTemas(false);
        themeToggle.focus();
        try {
            window.localStorage.setItem("tellus-sistema-tema", tema);
        } catch (erro) {
            console.warn("A preferência de cores só ficará ativa até fechar esta página.", erro);
        }
    });
});

document.addEventListener("click", (event) => {
    if (!event.target.closest(".seletor-tema")) {
        definirMenuTemas(false);
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !themeMenu.hidden) {
        definirMenuTemas(false);
        themeToggle.focus();
    }
});

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.body.classList.contains("menu-lateral-aberto")) {
        definirMenuLateralAberto(false);
        menuToggle.focus();
    }
});

aplicarTema(lerTemaSalvo());
atualizarDataTopo();
atualizarRodape();
window.TelaPainel.montar(document.querySelector("#dashboard-root"));
