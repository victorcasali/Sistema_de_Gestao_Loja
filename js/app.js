const pages = {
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
    }
};

const pageContent = document.querySelector("#page-content");
const breadcrumbCurrent = document.querySelector("#breadcrumb-current");
const dashboardContent = pageContent.innerHTML;
const navigationLinks = document.querySelectorAll(".nav-link");
const menuToggle = document.querySelector("#menu-toggle");
const sidebarBackdrop = document.querySelector("#sidebar-backdrop");

function renderPage(pageKey) {
    const page = pages[pageKey];

    if (!page) {
        return;
    }

    if (document.querySelector("#products-root")) {
        window.ProductsUI.unmount();
    }
    if (document.querySelector("#inventory-root")) {
        window.InventoryUI.unmount();
    }
    if (document.querySelector("#sales-root")) {
        window.SalesUI.unmount();
    }

    navigationLinks.forEach((link) => {
        const isCurrentPage = link.dataset.page === pageKey;
        link.classList.toggle("is-active", isCurrentPage);

        if (isCurrentPage) {
            link.setAttribute("aria-current", "page");
        } else {
            link.removeAttribute("aria-current");
        }
    });

    breadcrumbCurrent.textContent = page.title;

    if (pageKey === "dashboard") {
        pageContent.innerHTML = dashboardContent;
        setPageDate();
        return;
    }

    if (pageKey === "produtos") {
        pageContent.innerHTML = '<div id="products-root"></div>';
        window.ProductsUI.mount(document.querySelector("#products-root"));
        return;
    }

    if (pageKey === "estoque") {
        pageContent.innerHTML = '<div id="inventory-root"></div>';
        window.InventoryUI.mount(document.querySelector("#inventory-root"));
        return;
    }
    if (pageKey === "vendas") {
        pageContent.innerHTML = '<div id="sales-root"></div>';
        window.SalesUI.mount(document.querySelector("#sales-root"));
        return;
    }

    pageContent.innerHTML = `
        <section class="page-heading">
            <div>
                <p class="eyebrow">${page.eyebrow}</p>
                <h1>${page.title}</h1>
                <p class="page-description">${page.description}</p>
            </div>
            <span class="heading-date" id="heading-date"></span>
        </section>
        <section class="section-placeholder" aria-label="${page.title}">
            <span class="placeholder-icon" aria-hidden="true">✦</span>
            <h2>Em breve</h2>
            <p>${page.message} Por enquanto, esta tela é apenas uma prévia visual.</p>
        </section>
        <footer class="page-footer">Feito para simplificar o dia a dia da sua loja.</footer>
    `;

    setPageDate();
}

function setPageDate() {
    const dateOptions = { day: "numeric", month: "long", year: "numeric" };
    const currentDate = new Intl.DateTimeFormat("pt-BR", dateOptions).format(new Date());
    const headingDate = document.querySelector("#heading-date");
    const todayLabel = document.querySelector("#today-label");

    if (headingDate) {
        headingDate.textContent = currentDate;
    }

    if (todayLabel) {
        todayLabel.textContent = new Intl.DateTimeFormat("pt-BR", {
            weekday: "short",
            day: "numeric",
            month: "short"
        }).format(new Date());
    }
}

function setSidebarOpen(isOpen) {
    document.body.classList.toggle("sidebar-open", isOpen);
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Fechar menu" : "Abrir menu");
}

navigationLinks.forEach((link) => {
    link.addEventListener("click", () => {
        renderPage(link.dataset.page);
        setSidebarOpen(false);
    });
});

document.querySelector("[data-page-link='dashboard']").addEventListener("click", (event) => {
    event.preventDefault();
    renderPage("dashboard");
    setSidebarOpen(false);
});

menuToggle.addEventListener("click", () => {
    const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
    setSidebarOpen(!isOpen);
});

sidebarBackdrop.addEventListener("click", () => setSidebarOpen(false));

document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && document.body.classList.contains("sidebar-open")) {
        setSidebarOpen(false);
        menuToggle.focus();
    }
});

setPageDate();