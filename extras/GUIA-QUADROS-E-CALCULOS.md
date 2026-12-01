# Guia dos quadros e cálculos do Tellus Sistema

Este guia complementa o [Manual do Tellus Sistema](./README.md). Ele explica os cartões, resumos, tabelas e valores que aparecem nos módulos, incluindo o que cada número representa e como é calculado.

## Antes de interpretar os valores

- Os cálculos usam os registros salvos neste navegador e neste dispositivo.
- Os períodos incluem a data inicial e a data final selecionadas.
- Vendas canceladas continuam no histórico, mas não entram no faturamento, nos custos vendidos ou nos relatórios de vendas.
- Os valores monetários são apresentados em reais e arredondados para centavos.
- O sistema não inventa números quando não há registros. Alguns quadros mostram uma mensagem de ausência de dados.
- “Estimado” significa que o valor serve para acompanhamento da loja; não substitui escrituração ou orientação contábil.

## Cabeçalho comum às telas

- **Início / nome da tela:** indica onde você está no sistema.
- **Data no alto:** mostra a data atual do computador; não é um filtro dos relatórios.
- **Cores:** permite escolher Claro, Escuro ou Cigana. A preferência visual não altera os dados nem os cálculos.

## Dashboard

### Vendas de hoje

O valor é a soma dos totais finais das vendas concluídas na data de hoje. Cada venda já considera o desconto aplicado.

O texto menor mostra quantas vendas concluídas existem hoje. Uma venda cancelada não entra nessa soma.

### Faturamento do mês

Soma os totais finais das vendas concluídas desde o primeiro dia do mês até hoje. O detalhe abaixo mostra a quantidade de vendas consideradas.

### Despesas do mês

Mostra o total de despesas lançadas no período do mês, incluindo as compras de mercadorias registradas como informativas. O texto menor separa:

- **Operacionais:** gastos como energia, impostos e taxas;
- **Compras informativas:** compras registradas na categoria “Compra de mercadoria (informativo)”.

Assim fica visível o total anotado, sem descontar a compra de mercadoria novamente do resultado operacional.

### Lucro bruto estimado

Fórmula:

**Faturamento das vendas concluídas − custo das quantidades vendidas**

O custo é guardado nos itens no momento da venda. Em registros antigos sem esse custo salvo, o sistema pode usar o custo atual do cadastro. O Dashboard identifica o valor como estimado; no Financeiro, um aviso indica quando esse custo atual foi usado. Se não for possível encontrar o custo de algum item, o lucro aparece como indisponível em vez de mostrar um valor incompleto.

### Lista “Vendas de hoje”

Mostra até cinco vendas concluídas mais recentes do dia, com cliente (quando informado), horário e total da venda. É uma lista de consulta, não um segundo cálculo de faturamento.

### Atenção ao estoque

Conta variações ativas cujo saldo é igual ou menor que o estoque mínimo. O quadro mostra o produto, a variação, o saldo disponível e o mínimo cadastrado:

- **No mínimo:** saldo igual ao mínimo;
- **Abaixo do mínimo:** saldo menor que o mínimo.

Produtos ou variações inativos não geram alertas.

## Produtos

### Lista de produtos

- **Produto:** nome e código do cadastro geral.
- **Categoria:** grupo escolhido para organizar o catálogo.
- **Variações:** número de variações ativas. Ao passar o mouse ou focar no texto, é possível consultar os nomes.
- **Status:** indica se o produto está ativo ou inativo.
- **Ações:** permite editar ou ativar/desativar o produto.
- **Contagem ao final da lista:** quantidade de produtos que corresponde à pesquisa e ao filtro de status atuais; não é necessariamente o total de todo o cadastro.

### Dados de cada variação

Cada variação tem seu próprio saldo e identificador:

- **Custo de aquisição:** custo unitário usado para estimar o custo das vendas futuras.
- **Preço de venda:** preço sugerido ao adicionar a variação a uma venda; pode ser ajustado naquela venda.
- **Quantidade em estoque:** saldo disponível. Depois do cadastro, mudanças devem ser feitas no módulo Estoque para ficarem registradas no histórico.
- **Estoque mínimo:** limite usado para formar alertas.
- **Unidade de medida:** unidade na qual o saldo é contado, como unidade, kg ou ml.

Imagem e descrição são opcionais. Desativar um produto impede novas vendas, mas preserva os registros antigos.

## Estoque

### Variações ativas

Conta as variações ativas que pertencem a produtos ativos. Cada variação é contada uma vez, mesmo que seu saldo esteja zerado.

### No mínimo ou abaixo

Conta as variações ativas com **saldo menor ou igual ao mínimo**. O painel de alertas diferencia saldo exatamente no mínimo de saldo abaixo dele.

### Saldo atual

Ao selecionar produto e variação no formulário, o sistema mostra o saldo atual daquela variação antes de registrar a movimentação.

### Tipos de movimentação

- **Entrada de mercadoria:** soma a quantidade informada ao saldo.
- **Saída:** subtrai a quantidade por um motivo operacional.
- **Perda:** subtrai unidades perdidas, danificadas ou inutilizadas.
- **Ajuste de quantidade:** recebe o saldo final contado, não a diferença. O histórico mostra o saldo anterior e o novo.
- **Venda:** redução automática criada junto com a venda.
- **Estorno de venda:** entrada automática quando uma venda é cancelada.

Entradas, saídas e perdas pedem uma quantidade maior que zero. Saída e perda são recusadas se deixarem o saldo negativo. O ajuste é recusado quando o saldo contado é igual ao saldo atual; quando é diferente, o histórico registra a diferença e os dois saldos.

O cadastro de produto com saldo inicial positivo também cria uma movimentação de entrada. O motivo informado em cada movimentação ajuda a entender por que o saldo mudou.

### Histórico de movimentações

As colunas mostram data, produto e variação, tipo, alteração de quantidade e motivo. Entradas e estornos aparecem com sinal positivo; saídas, perdas e vendas aparecem com sinal negativo. Ajustes mostram `saldo anterior → saldo novo`.

O filtro seleciona o tipo de movimento. A lista mostra até 20 registros por página; a paginação organiza a consulta, mas não apaga movimentos.

## Vendas

### Campos da venda

- **Cliente:** opcional; se não for preenchido, o histórico usa “Cliente não informado”.
- **Forma de pagamento:** obrigatória.
- **Canal:** opcional; pode ser Loja física, WhatsApp, Instagram ou Barracão.
- **Vendedor responsável:** obrigatório; identifica quem registrou a venda.
- **Produtos e variações:** cada linha representa uma variação vendida, sua quantidade e preço unitário.

### Subtotal do item

Para cada linha:

**Quantidade × preço unitário**

O resultado da linha é arredondado para centavos.

### Subtotal, desconto e total

- **Subtotal:** soma dos subtotais de todas as linhas.
- **Desconto:** percentual aplicado ao subtotal, arredondado para centavos.
- **Total:** subtotal menos o valor do desconto.

O estoque é baixado na mesma operação que grava a venda e seus itens. Se algum saldo for insuficiente, a venda não deve ficar parcialmente gravada.

**Taxas de cartão, impostos ou comissões não são calculados automaticamente dentro da venda.** Se houver um valor a registrar, lance-o no Financeiro, usando a categoria apropriada.

### Vendas registradas

O resumo indica quantas vendas estão concluídas e quantas estão canceladas. A tabela mostra data e hora, cliente e itens, forma de pagamento e canal, vendedor, total e situação.

O histórico apresenta até 10 vendas por página. Cancelar uma venda não apaga o registro: marca a situação como cancelada, devolve as quantidades ao estoque e registra o estorno. O total cancelado não entra nos indicadores financeiros.

## Financeiro

Escolha as datas do período e pressione **Atualizar período**. O intervalo inclui os dias inicial e final completos.

### Faturamento

Soma o total final das vendas concluídas no período, já descontados os descontos das vendas.

### Custo dos produtos vendidos

Soma, para cada item vendido:

**Quantidade vendida × custo unitário**

O custo fica registrado no item da venda para não mudar quando o cadastro do produto for editado depois. Vendas antigas sem custo registrado podem usar o custo atual do cadastro e recebem um aviso.

### Lucro bruto estimado

**Faturamento − custo dos produtos vendidos**

### Total de despesas registradas

Soma todas as despesas lançadas no período, inclusive compras de mercadorias registradas como informativas.

### Despesas operacionais

Soma as despesas do período, exceto a categoria **Compra de mercadoria (informativo)**. Exemplos de categorias operacionais incluem energia, aluguel, transporte, impostos e taxas.

### Compras de mercadorias

Mostra separadamente o total anotado na categoria de compra de mercadoria. Esse valor aparece nas despesas registradas, mas não é subtraído de novo do resultado operacional: o custo da mercadoria entra no cálculo quando os itens são vendidos.

Uma entrada de quantidade no módulo Estoque não cria automaticamente uma despesa financeira nem registra o valor pago ao fornecedor. Para acompanhar o valor da compra, registre também a despesa informativa; os dois registros têm finalidades diferentes.

### Resultado operacional estimado

**Lucro bruto estimado − despesas operacionais**

Compras de mercadorias ficam fora dessa subtração para evitar contagem duplicada.

### Despesas do período

A lista mostra data, descrição, categoria e valor das despesas incluídas no intervalo. O número ao lado do título conta todas as despesas registradas, inclusive compras informativas.

### Impostos, taxas e tarifas

A categoria **Impostos e taxas** é preenchida manualmente com data, descrição e valor. O sistema não calcula automaticamente uma taxa percentual de cartão, imposto sobre venda ou comissão. Esses valores só entram nos cálculos depois de serem registrados como despesa.

## Relatórios

Escolha as datas inicial e final e pressione **Atualizar relatórios**. O mesmo período é aplicado às vendas, despesas e movimentações. Vendas canceladas são excluídas dos indicadores e tabelas de vendas.

### Cartões de resumo

- **Vendas concluídas:** quantidade de vendas concluídas no período.
- **Faturamento:** soma do total final dessas vendas, após descontos.
- **Despesas registradas:** soma das despesas do período, incluindo compras informativas.
- **Movimentações:** quantidade de movimentos de estoque no período, como entradas, perdas, vendas e estornos.
- **Média de vendas por dia:** quantidade de vendas concluídas dividida pelo número de dias corridos do intervalo, contando dias sem venda.
- **Pagamento mais usado:** forma de pagamento presente no maior número de vendas concluídas. Em empate, o sistema compara o faturamento das formas empatadas e depois ordena pelo nome.
- **Faturamento médio por dia:** faturamento do período dividido pelo mesmo número de dias corridos.

O cartão exibe uma casa decimal para a média de vendas por dia. Por exemplo, uma venda em três dias aparece como **0,3 venda por dia**; o cálculo interno é 1 ÷ 3.

### Vendas por cliente

Agrupa vendas concluídas por nome do cliente e mostra quantidade de vendas e faturamento. Nomes são agrupados sem diferenciar maiúsculas de minúsculas. Vendas sem cliente ficam em **Não informado**.

### Produtos mais vendidos

Agrupa as quantidades por produto, somando suas variações. A coluna **Subtotal dos itens** soma quantidade vezes preço unitário antes do desconto geral da venda. Por isso, esse subtotal pode ser diferente do total líquido da venda quando houve desconto.

### Vendas por vendedor

Mostra para Indiara, Pamela e NegoDom a quantidade de vendas concluídas e o faturamento correspondente. Vendedores sem venda aparecem com zero.

### Produtos menos vendidos

Mostra até cinco produtos ativos com menos unidades vendidas no período. Inclui produtos sem venda, que aparecem com zero. A soma é por produto, não por variação.

### Tabelas do período

- **Vendas no período:** data, cliente e itens, canal, pagamento, vendedor e total final.
- **Despesas no período:** data, descrição, categoria e valor; compras informativas também aparecem.
- **Movimentações de estoque:** data e hora, produto e variação, tipo, quantidade e motivo.

As tabelas de vendas, despesas e movimentações têm paginação própria, com até 15 registros por página. O botão CSV exporta as vendas concluídas do período selecionado.

## Configurações

- **Exportar backup JSON:** cria um arquivo com os dados do sistema para guardar fora do computador.
- **Validar e restaurar backup:** verifica o arquivo antes de pedir confirmação. A restauração substitui os dados atuais.
- **Limpar histórico e manter catálogo:** remove vendas, itens vendidos, despesas e movimentações; mantém produtos e saldos atuais e cria movimentos de abertura.
- **Zerar todos os dados:** remove produtos, variações, saldos, vendas, despesas e movimentações.

As opções de limpeza são permanentes e exigem confirmação. Exporte e confira um backup antes de usá-las.

## Exemplo dos cálculos

Este exemplo foi usado em um teste separado; não são dados adicionados à loja.

1. Uma venda concluída teve subtotal de **R$ 28,00**: duas velas a R$ 10,00 e um dendê a R$ 8,00.
2. O desconto de 10% foi **R$ 2,80**, então o faturamento da venda foi **R$ 25,20**.
3. O custo das unidades vendidas foi **R$ 8,00**. O lucro bruto estimado foi **R$ 25,20 − R$ 8,00 = R$ 17,20**.
4. Foram registradas uma taxa de **R$ 2,00**, energia de **R$ 3,50** e uma compra informativa de **R$ 12,00**. O total de despesas registradas foi **R$ 17,50**; as despesas operacionais foram **R$ 5,50** e a compra informativa ficou separada.
5. O resultado operacional estimado foi **R$ 17,20 − R$ 5,50 = R$ 11,70**.
6. Em um período de três dias com uma venda concluída, a média foi **1 ÷ 3 = 0,3 venda por dia** na tela, e o faturamento médio foi **R$ 25,20 ÷ 3 = R$ 8,40 por dia**.

Também foi testado um excesso de venda e uma perda maior que o saldo: ambos foram recusados sem deixar o estoque negativo. Uma segunda venda cancelada ficou no histórico, devolveu o estoque e não entrou nos cálculos de faturamento.
