# Manual de uso — Raiz & Loja

**TerraSol Tec**  
Montagem e apresentação: **Victor Casali**

Este manual explica como abrir e usar o sistema da loja, o que cada módulo apresenta e como levar o projeto e os dados para outro computador.

## 1. Antes de começar

O sistema foi preparado para uma loja pequena usar em um computador com Windows, mesmo sem internet. Ele usa o navegador para guardar os dados localmente.

- Use uma versão atual do Microsoft Edge ou do Google Chrome.
- Não é necessário instalar extensões, bibliotecas ou programas para usar as telas.
- Mantenha juntos o arquivo `index.html` e as pastas `css`, `js` e `img`.
- Os dados ficam no navegador do computador onde foram cadastrados; eles não são gravados automaticamente na pasta do projeto nem sincronizados com outros computadores.

## 2. Como abrir o sistema

1. Abra a pasta do projeto.
2. Dê dois cliques em `index.html` e escolha Edge ou Chrome, se o Windows perguntar.
3. Use o menu lateral para entrar em Dashboard, Produtos, Estoque, Vendas, Financeiro, Relatórios ou Configurações.

O sistema e suas imagens estão nos arquivos locais, então as telas não precisam buscar conteúdo na internet. A primeira abertura cria o espaço local onde os dados serão guardados.

## 3. Módulos

### Dashboard

É o resumo da loja:

- **Vendas de hoje:** quantidade e valor das vendas concluídas na data atual.
- **Faturamento do mês:** total final das vendas do mês, já com descontos.
- **Despesas do mês:** despesas registradas no período; compras de mercadorias são apresentadas separadamente.
- **Lucro bruto estimado:** faturamento menos o custo dos produtos vendidos.
- **Vendas de hoje:** mostra até cinco vendas recentes.
- **Atenção ao estoque:** lista as variações com quantidade igual ou inferior ao estoque mínimo.

Quando ainda não existem registros, o painel mostra valores reais zerados e mensagens informando que não há vendas ou alertas. Ele não preenche os números com exemplos.

### Produtos

Produtos representam os itens do catálogo. Cada produto tem nome, categoria e código; a descrição e a imagem são opcionais. O código precisa ser único.

Cada produto precisa ter ao menos uma variação. Uma variação pode representar, por exemplo, um tamanho ou uma cor, e tem nome, custo, preço de venda, quantidade, estoque mínimo e unidade de medida. O estoque de cada variação é separado.

Para criar ou editar um produto:

1. Abra **Produtos** e escolha a opção para adicionar ou editar.
2. Preencha os campos obrigatórios e adicione pelo menos uma variação completa.
3. Salve o formulário. Se algum campo estiver faltando ou inválido, o sistema informa o que precisa ser corrigido sem apagar o que foi preenchido.

Não é necessário escolher uma imagem. Ela pode ser adicionada ou trocada depois, editando o produto. Para alterar a quantidade de um produto já cadastrado, use **Estoque**; assim a mudança também fica registrada no histórico. Produtos usados em vendas podem ser desativados, mas não são removidos definitivamente.

#### Importar produtos por JSON

Em **Produtos**, use a opção de importar um arquivo JSON. Cada produto do arquivo precisa ter `name`, `category`, `code` e uma lista `variations`. Exemplo:

```json
[
  {
    "name": "Vela",
    "category": "Velas",
    "code": "VELA-001",
    "description": "Vela branca",
    "variations": [
      {
        "name": "Pequena",
        "cost": 2.5,
        "salePrice": 5,
        "stock": 10,
        "minimumStock": 2,
        "unit": "un"
      }
    ]
  }
]
```

O arquivo precisa ser JSON válido e cada produto precisa ter ao menos uma variação. A importação não traz imagens; elas podem ser adicionadas depois. Unidades aceitas incluem unidade (`un`), quilo (`kg`), grama (`g`), litro (`l`), mililitro (`ml`), pacote, caixa, par e metro (`m`).

### Estoque

O estoque é controlado por variação. Em **Estoque**, selecione o produto e a variação e registre uma movimentação:

- **Entrada de mercadoria:** soma a quantidade informada.
- **Saída:** reduz a quantidade.
- **Perda:** registra uma redução por perda ou dano.
- **Ajuste de quantidade:** informa o novo saldo contado; sempre descreva o motivo.

Informe a quantidade e o motivo da movimentação. Saídas, perdas e vendas não podem deixar o saldo negativo. O histórico mostra data, item, variação, tipo, quantidade/saldo e motivo. Ele é paginado, não apaga os registros automaticamente e inclui as baixas feitas pelas vendas.

Os alertas aparecem quando o saldo de uma variação chega ao estoque mínimo ou fica abaixo dele.

### Vendas

Uma venda pode ter vários produtos e variações. O sistema mostra a quantidade disponível, inicia com o preço cadastrado e calcula subtotal, desconto e total.

Ao registrar:

1. Selecione **Indiara**, **Pamela** ou **NegoDom** como funcionário responsável.
2. Escolha a forma de pagamento e o canal (loja física, WhatsApp ou Instagram).
3. Adicione os produtos/variações e informe quantidade, preço unitário e desconto.
4. O cliente é opcional. Confira o total e confirme a venda.

A seleção do funcionário é obrigatória. O nome fica salvo na venda, aparece no histórico e nos relatórios e acompanha as vendas exportadas para CSV. Registros antigos que não tenham essa informação aparecem como “Não informado”.

Ao confirmar, a venda, seus itens, o histórico de estoque e a baixa das quantidades são gravados juntos. Se não houver saldo suficiente ou algum passo falhar, a venda não deve deixar o estoque parcialmente alterado. O histórico de vendas é paginado.

### Financeiro

Escolha as datas inicial e final para consultar um período. Para registrar uma despesa, preencha data, descrição, categoria e valor.

- **Faturamento:** total final das vendas concluídas, já descontados os descontos.
- **Custo dos produtos vendidos:** soma da quantidade vendida multiplicada pelo custo de cada unidade.
- **Lucro bruto estimado:** faturamento menos o custo dos produtos vendidos.
- **Despesas operacionais:** gastos da rotina da loja, como aluguel, energia ou transporte.
- **Resultado operacional estimado:** lucro bruto menos despesas operacionais.
- **Compra de mercadoria:** aparece separadamente como informação e não é subtraída novamente, evitando contar duas vezes um custo que já entra quando o produto é vendido.

Exemplo: duas unidades custaram R$ 4,00 cada e foram vendidas a R$ 10,00 cada. Com R$ 2,00 de desconto, o faturamento é R$ 18,00; o custo é R$ 8,00; o lucro bruto estimado é R$ 10,00. Se houver R$ 5,00 de despesas operacionais, o resultado operacional estimado fica em R$ 5,00. Esses valores são estimativas de gestão, não substituem a contabilidade.

O custo utilizado numa venda nova é guardado junto com os itens vendidos. Alterações posteriores no cadastro do produto não mudam esse custo histórico.

### Relatórios

Escolha um período para consultar vendas, vendas por canal, produtos mais vendidos, despesas e movimentações de estoque. As datas escolhidas são aplicadas às tabelas do relatório. As listas maiores têm paginação.

O botão **Exportar vendas para CSV** gera um arquivo que pode ser aberto em planilhas. Ele inclui data, cliente, funcionário, canal, pagamento, subtotal, desconto e total. O botão fica indisponível quando não há vendas no período.

### Configurações e backups

Em **Configurações**, use **Exportar backup JSON** para salvar uma cópia dos produtos, variações, imagens, estoque, movimentações, vendas, itens vendidos e despesas.

Para restaurar:

1. Escolha o arquivo JSON de backup.
2. Aguarde a validação.
3. Leia o aviso e confirme somente se deseja substituir os dados atuais.

Um arquivo inválido é rejeitado antes de alterar o banco. Restaurar um arquivo válido substitui os dados atuais pelos dados dele. Se quiser manter a versão atual, exporte outro backup antes de restaurar.

## 4. Levar o sistema para outro computador

Os dados não passam para outro computador apenas copiando a pasta do projeto. Faça a transferência assim:

1. **No computador atual:** abra o sistema e, em **Configurações**, exporte um backup JSON. Guarde o arquivo em um pendrive ou em outro local seguro.
2. Copie a pasta completa do projeto para o novo computador, mantendo `index.html` e as pastas `css`, `js` e `img` juntas.
3. **No novo computador:** abra o `index.html` com Edge ou Chrome.
4. Entre em **Configurações**, escolha o arquivo de backup e confirme a restauração depois de ler o aviso.
5. Confira Produtos, Estoque e algumas vendas/relatórios; depois faça um novo backup no novo computador.

Se continuar usando os dois computadores, os dados não se sincronizam. Escolha um computador como principal e transfira atualizações com backup e restauração. Restaurar substitui os dados existentes naquele computador, portanto salve um backup antes.

## 5. Cuidados para não perder dados

- Faça backups frequentes e mantenha cópias fora do computador.
- Antes de apagar dados do navegador, limpar os dados de navegação ou trocar de computador, exporte um backup.
- Não renomeie, mova ou apague arquivos dentro das pastas `css`, `js` e `img`.
- Não abra uma cópia diferente do projeto esperando ver os mesmos dados: cada navegador/instalação mantém seus dados locais.
- Não compartilhe o arquivo de backup publicamente; ele contém os registros da loja.

## 6. Arquivos do projeto

- `index.html`: estrutura das telas, navegação e carregamento dos arquivos locais.
- `css/style.css`: cores, tamanhos, disposição e adaptação para telas menores.
- `js/banco-de-dados.js`: gravação e consulta dos dados locais.
- Arquivos `js/servico-*.js`: regras de produtos, estoque, vendas, financeiro, relatórios e backups.
- Arquivos `js/produtos.js`, `js/estoque.js`, `js/vendas.js`, `js/financeiro.js`, `js/painel.js`, `js/relatorios.js` e `js/configuracoes.js`: telas de cada módulo.
- `img`: logotipos utilizados pelo sistema.
- `backup`: local onde podem ser guardadas cópias de backup exportadas.

## 7. Ajuda rápida

- **Não consigo registrar uma venda:** verifique se há um produto ativo, uma variação ativa com estoque e se funcionário, pagamento, canal, quantidade e preço foram preenchidos.
- **O estoque está diferente do esperado:** confira a variação selecionada e o histórico de movimentações. As quantidades de variações diferentes não são somadas automaticamente.
- **O Dashboard ainda está carregando:** atualize a página. O painel consulta o banco local ao abrir; se o problema persistir, verifique se o navegador permite o armazenamento local e se os arquivos `js` estão na pasta correta.
- **Não vejo meus dados no outro computador:** restaure nele o backup JSON exportado do computador onde os dados foram cadastrados.
- **Não há dados nos relatórios:** confira se o período selecionado inclui as datas dos registros.

---

© 2026 TerraSol Tec. Todos os direitos reservados.  
Desenvolvido por Victor Casali.
