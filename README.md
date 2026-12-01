# Manual do Tellus Sistema

**TerraSol Tec**  
Montagem e apresentação: **Victor Casali**

Este manual explica como abrir, usar, proteger e transferir o Tellus Sistema. Foi escrito para acompanhar a rotina de uma pequena loja e também pode servir de base para uma apresentação ou para gerar um PDF.

> **Importante:** o sistema guarda os dados no navegador deste computador. Ele não sincroniza os registros com a internet nem com outros computadores. Faça cópias de segurança antes de limpar o navegador, mudar de computador ou reinstalar o Windows.

## 1. Para que serve

O Tellus Sistema ajuda a organizar:

- o catálogo de produtos e suas variações;
- as quantidades de cada variação em estoque;
- as vendas e os vendedores responsáveis;
- as despesas e os resultados estimados;
- relatórios por período;
- cópias de segurança em arquivo JSON.

O sistema foi preparado para funcionar localmente no Windows, sem serviços externos e sem bibliotecas de interface. Os dados ficam no IndexedDB do navegador.

## 2. Como abrir pela primeira vez

1. Mantenha juntos `index.html` e as pastas `css`, `js` e `img`.
2. Dê dois cliques em `index.html` e abra com uma versão atual do Microsoft Edge ou Google Chrome.
3. Use o menu lateral para navegar entre Dashboard, Produtos, Estoque, Vendas, Financeiro, Relatórios e Configurações.
4. Cadastre os produtos e o saldo inicial antes de começar a registrar vendas.
5. Faça um primeiro backup depois de preparar o catálogo.

Não é necessário instalar extensões ou conectar-se à internet para usar os módulos. Evite mover a pasta do projeto depois de começar a cadastrar dados. A forma como navegadores tratam páginas abertas diretamente por arquivo pode variar; se mover ou copiar a pasta, confira os dados e restaure um backup quando necessário.

## 3. Onde ficam os dados

Os registros são guardados no IndexedDB do navegador e do perfil do Windows que abriu o sistema. Eles não ficam dentro do `README.md`, da pasta `img` nem de um arquivo de planilha.

Isso significa que:

- limpar os dados do navegador pode apagar os registros;
- abrir em outro computador ou em outro perfil do navegador não transfere os dados;
- uma cópia da pasta do projeto, sozinha, não inclui o banco local;
- um backup JSON salvo fora do computador pode ser restaurado em outra instalação.

O sistema conserva identificadores internos antigos do banco e do formato JSON para continuar encontrando os dados já cadastrados e aceitar backups existentes. Esses nomes internos não são o nome mostrado na tela e **não devem ser renomeados**.

## 4. Dashboard

O Dashboard é um resumo dos dados salvos:

- **Vendas de hoje:** quantidade e faturamento das vendas feitas na data atual.
- **Faturamento do mês:** total das vendas concluídas no mês, já considerando descontos.
- **Despesas do mês:** despesas registradas; compras de mercadorias são apresentadas separadamente.
- **Lucro bruto estimado:** faturamento menos o custo dos produtos que foram vendidos.
- **Vendas de hoje:** lista algumas vendas recentes.
- **Atenção ao estoque:** aponta variações no estoque mínimo ou abaixo dele.

Os valores são calculados com os registros locais. Quando ainda não há vendas, despesas ou alertas, o sistema informa isso em vez de inventar resultados.

## 5. Produtos

Um produto é o cadastro geral do item. Ele tem nome, categoria e código; descrição e imagem são opcionais. O código de cada produto precisa ser único.

Um produto deve ter pelo menos uma variação. Variações representam opções com estoques independentes, por exemplo, vela branca pequena e vela vermelha grande. Cada variação tem:

- nome ou características;
- custo de aquisição e preço de venda;
- quantidade disponível e estoque mínimo;
- unidade de medida.

### Cadastrar ou editar

1. Abra **Produtos** e escolha adicionar ou editar.
2. Preencha os campos obrigatórios.
3. Adicione e complete pelo menos uma variação.
4. Salve. Se houver um campo inválido, leia a mensagem e corrija sem fechar o formulário.

A imagem não é obrigatória: produtos sem foto continuam disponíveis para estoque e vendas. Uma imagem pode ser adicionada ou trocada depois. Produtos que já foram usados em vendas podem ser desativados; não são apagados definitivamente do histórico.

Para mudar saldo, use **Estoque** em vez de alterar a quantidade diretamente no cadastro. Assim, a mudança fica explicada no histórico de movimentações.

### Importar produtos por JSON

Na tela de Produtos, a importação aceita uma lista de produtos com uma ou mais variações. Exemplo de estrutura:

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

O exemplo é apenas um modelo para montar um arquivo; ele não é carregado automaticamente. Use JSON válido, valores numéricos não negativos e códigos únicos. Unidades disponíveis incluem `un`, `kg`, `g`, `l`, `ml`, `pacote`, `caixa`, `par` e `m`. A imagem pode ser incluída depois pela edição do produto.

## 6. Estoque

O estoque é controlado por variação. Selecione o produto e a variação corretos antes de registrar:

- **Entrada de mercadoria:** aumenta o saldo;
- **Saída:** reduz o saldo;
- **Perda:** registra uma redução por dano ou perda;
- **Ajuste:** registra o saldo contado e o motivo da diferença.

Toda movimentação tem data, produto, variação, quantidade e motivo. Saídas, perdas e vendas não podem deixar o saldo negativo. O histórico é paginado e não desaparece com o tempo; as baixas das vendas e as devoluções de estoque por cancelamento também ficam registradas nele.

O alerta de reposição aparece quando a quantidade de uma variação chega ao estoque mínimo ou fica abaixo dele.

## 7. Vendas

Uma venda pode conter vários produtos e variações. O formulário permite conferir o saldo, a quantidade, o preço unitário e o desconto antes de confirmar. O cliente é opcional.

Para registrar:

1. Selecione Indiara, Pamela ou NegoDom como vendedor.
2. Escolha forma de pagamento e canal.
3. Adicione os produtos, variações e quantidades.
4. Confira subtotal, desconto e total.
5. Confirme e aguarde a mensagem de conclusão.

A data e a hora são registradas automaticamente. A venda, os itens vendidos, a movimentação e a baixa no estoque são gravados juntos: se não houver estoque suficiente ou uma etapa falhar, o estoque não fica parcialmente alterado. O histórico mostra o vendedor, a situação da venda e é paginado.

Registros antigos sem vendedor aparecem como “Não informado”. Se uma venda concluída tiver sido registrada incorretamente, escolha **Cancelar venda** no histórico, confirme a ação e informe o motivo. O sistema marca o registro original como cancelado e, na mesma operação, devolve as quantidades ao estoque e cria um movimento de estorno. Depois, registre uma nova venda com os dados corretos. O registro cancelado continua visível para consulta, mas não entra no faturamento, nos indicadores ou nos relatórios de vendas. Não é uma edição que apaga o registro original.

## 8. Financeiro

Escolha as datas do período para consultar receitas, custos e despesas.

- **Faturamento:** total final das vendas, já descontados os descontos.
- **Custo dos produtos vendidos:** soma do custo registrado para cada unidade vendida.
- **Lucro bruto estimado:** faturamento menos o custo dos produtos vendidos.
- **Despesas operacionais:** gastos de funcionamento, como aluguel, energia ou transporte.
- **Resultado operacional estimado:** lucro bruto estimado menos despesas operacionais.
- **Compra de mercadoria:** pode ser registrada como informação de compra, mas é separada das despesas operacionais para não descontar novamente o custo que entra quando a mercadoria é vendida.

### Exemplo simples

Uma loja compra duas unidades por R$ 4,00 cada e vende as duas por R$ 10,00 cada, dando R$ 2,00 de desconto:

- faturamento final: R$ 18,00;
- custo das unidades vendidas: R$ 8,00;
- lucro bruto estimado: R$ 10,00;
- se as despesas operacionais forem R$ 5,00, o resultado operacional estimado será R$ 5,00.

São valores para acompanhar a gestão da loja; não substituem a escrituração ou orientação contábil. O custo usado em uma venda fica guardado com os itens e não é alterado por mudanças futuras no cadastro do produto.

## 9. Relatórios

Defina uma data inicial e uma data final e escolha **Atualizar relatórios**. O filtro de período é aplicado às vendas, aos clientes, aos produtos, às despesas e às movimentações.

Os relatórios consideram apenas vendas concluídas; vendas canceladas continuam no histórico, mas não entram nos valores. Os relatórios incluem:

- vendas concluídas e faturamento do período;
- despesas e movimentações registradas;
- vendas por cliente, incluindo “Não informado” quando o cliente não foi preenchido;
- vendas por vendedor;
- produtos mais vendidos e até cinco produtos ativos com menos unidades vendidas;
- média de vendas por dia e forma de pagamento mais usada;
- tabela detalhada das vendas, despesas e movimentações.

A média de vendas por dia divide a quantidade de vendas pelos dias corridos do período selecionado, contando também dias sem venda. O faturamento médio diário usa o mesmo número de dias. “Produtos menos vendidos” considera produtos ativos com variações ativas; produtos sem venda dentro do período aparecem com zero unidade. A forma de pagamento mais usada é a que aparece no maior número de vendas; em caso de empate, o faturamento ajuda a ordenar.

O botão de CSV exporta as vendas do período para abrir em um programa de planilhas. O arquivo inclui cliente, vendedor, canal, pagamento, subtotal, desconto e total.

## 10. Cópias de segurança

### Exportar

1. Abra **Configurações**.
2. Escolha **Exportar backup JSON**.
3. Salve o arquivo em uma pasta fora da pasta do sistema.
4. Faça uma segunda cópia em um pendrive, unidade externa ou local seguro.

O backup contém produtos, imagens, variações, saldos atuais, movimentações, vendas, itens vendidos e despesas. Trate-o como informação privada da loja.

### Restaurar

1. Faça primeiro um backup dos dados atuais.
2. Em **Configurações**, selecione o JSON desejado.
3. Aguarde a validação e leia o aviso.
4. Confirme somente se aceita substituir o banco atual pelo conteúdo do arquivo.
5. Confira as telas depois da restauração.

Um arquivo inválido é rejeitado antes de alterar os dados. Restaurar um arquivo válido substitui os registros atuais. Os backups também guardam o estado e o motivo de cancelamento das vendas. Um backup antigo sem campo de vendedor continua podendo ser aceito; essas vendas aparecem sem vendedor informado.

### Há backup automático?

Na versão atual, o backup é manual. Um navegador não pode gravar silenciosamente arquivos em qualquer pasta do Windows. Um backup automático salvo apenas no próprio IndexedDB também não protegeria contra a limpeza dos dados do navegador ou contra defeito do computador.

Para automatizar uma cópia externa, o usuário teria de escolher e autorizar uma pasta, e o navegador precisaria oferecer a API de acesso a arquivos. Isso depende do navegador, das permissões e da forma como o sistema é aberto. A alternativa mais simples e confiável enquanto o sistema funciona offline é exportar o JSON com frequência e manter cópias em outro dispositivo. A implementação de automação deve ser decidida separadamente, incluindo frequência, local e comportamento se o navegador estiver fechado.

## 11. Como transferir para outro computador

1. No computador atual, exporte um backup JSON em **Configurações**.
2. Copie a pasta completa do projeto, incluindo `index.html`, `css`, `js` e `img`.
3. No computador novo, abra `index.html` com Edge ou Chrome.
4. Restaure o JSON em **Configurações**.
5. Confira produtos, quantidades, vendas e relatórios; depois exporte um novo backup.

Os computadores não sincronizam entre si. Escolha qual será o computador principal e transfira os dados com backup e restauração. Restaurar substitui os dados daquela instalação.

## 12. Como zerar os dados ou o histórico

**A versão atual não tem um botão de reset.** Antes de qualquer limpeza, exporte um backup e guarde uma cópia intocada.

### Zerar todo o sistema

O arquivo abaixo representa um backup vazio. Salve o conteúdo em um arquivo com extensão `.json`, selecione-o em **Configurações** e confirme a restauração. Isso apaga produtos, variações, quantidades, vendas, movimentações e despesas daquela instalação.

```json
{
  "formato": "raiz-loja-backup",
  "versao": 1,
  "exportadoEm": "2026-12-01T00:00:00.000Z",
  "dados": {
    "products": [],
    "variations": [],
    "stockMovements": [],
    "sales": [],
    "saleItems": [],
    "expenses": []
  }
}
```

O texto `raiz-loja-backup` é um identificador interno necessário para compatibilidade, não é o nome do programa.

### Limpar o histórico e manter catálogo e saldo atual

Não existe uma opção pronta para limpar somente o histórico. Se for necessário iniciar uma nova etapa mantendo os produtos e as quantidades atuais:

1. Exporte um backup e faça uma cópia de segurança adicional.
2. Edite **uma cópia** do JSON em um editor de texto.
3. Mantenha `products` e `variations` sem alterações; isso conserva o cadastro e o saldo atual.
4. Troque o conteúdo das listas `sales`, `saleItems`, `stockMovements` e `expenses` por `[]`.
5. Salve como outro arquivo `.json`, importe-o e confirme somente depois de verificar que editou a cópia.

Essa limpeza apaga o histórico financeiro e de estoque. As quantidades atuais permanecem, mas passam a ser o saldo de abertura sem o histórico anterior que explica como chegaram a esse número. Não use esse procedimento para corrigir uma venda isolada; cancele a venda no histórico e registre outra com os dados corretos.

## 13. Estrutura dos arquivos

- `index.html`: estrutura inicial, marca, menu e carregamento das telas.
- `css/style.css`: cores, fontes, organização da página e adaptação para telas menores.
- `js/banco-de-dados.js`: abre o IndexedDB e grava ou consulta os registros.
- `js/servico-produtos.js`, `js/servico-estoque.js`, `js/servico-vendas.js`, `js/servico-financeiro.js`, `js/servico-relatorios.js` e `js/servico-backup.js`: validações, cálculos e regras dos módulos.
- `js/produtos.js`, `js/estoque.js`, `js/vendas.js`, `js/financeiro.js`, `js/painel.js`, `js/relatorios.js` e `js/configuracoes.js`: telas e interação com os serviços.
- `img`: logos usadas na interface.
- `backup`: exemplos de arquivos de backup mantidos com o projeto; não substituem os backups reais exportados da loja.

Não renomeie arquivos ou pastas sem atualizar os caminhos correspondentes em `index.html`.

## 14. Dúvidas frequentes

**O histórico expira ou apaga sozinho?**  
Não há um prazo de expiração nem um limite por quantidade. As listas têm paginação para facilitar a consulta. O banco cresce conforme os registros; exporte backups com frequência e acompanhe o espaço disponível no computador.

**Uma venda pode deixar o estoque negativo?**  
Não. O sistema confere o saldo disponível e grava a venda junto com a baixa em uma transação.

**Não apareceu a venda?**  
Confira os campos obrigatórios, o estoque da variação escolhida e a mensagem exibida depois de confirmar. Se a operação falhar, veja o histórico antes de tentar novamente para evitar duplicar uma venda.

**Posso apagar os dados do navegador?**  
Somente depois de exportar e conferir o backup. Limpar os dados do navegador pode apagar o IndexedDB.

**O botão de ajuda poderia enviar um e-mail?**  
Um botão desse tipo precisaria de um endereço oficial. Normalmente ele abriria um rascunho no programa de e-mail configurado; não enviaria uma mensagem diretamente nem garantiria envio offline.

---

© 2026 TerraSol Tec. Todos os direitos reservados.  
Desenvolvido por Victor Casali.
