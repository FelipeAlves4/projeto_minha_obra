# Fase 08 — Uso diário e navegação

Objetivo: reduzir toques para os registros mais frequentes e deixar claro o que falta receber e pagar, sem alterar o esquema SQLite.

- Início: totais separados, acionáveis, com estados de carregamento/erro; atalhos de compra, diária e orçamento abrem formulários diretamente, quando os cadastros necessários existem. A lista de orçamentos permanece disponível por um acesso separado.
- Obras: cadastro inicial conduz de cliente para obra com o cliente já escolhido. É possível cadastrar outro cliente sem perder o formulário da obra nova. Concluir/reabrir requer confirmação, preservando os registros financeiros.
- Uma obra na tela inicial ou em Obras abre seu acerto; o botão de compras dentro do acerto conserva o filtro da obra.
- Compras: filtro recolhido inicialmente e data de hoje preenchida. Se houver uma única obra em andamento, ela é selecionada automaticamente.
- Diárias: seleção automática somente se houver uma única opção de trabalhador ativo ou obra em andamento. Se faltar cadastro, o aplicativo orienta o próximo passo.
- Ajustes: a proteção e o backup permanecem disponíveis. As telas de erro de carga não fingem que os cadastros estão vazios.

## Verificação em Android

Usar registros fictícios, conferir os atalhos, listas e a mudança de obra entre telas. Testar fonte ampliada, teclado, retorno ao início, scroll, conclusão/reabertura, falha de carregamento, proteção e backup. O teclado, o PDF e os seletores nativos precisam de teste físico. A prévia web mantém dados apenas em memória e não comprova persistência no Android.

Não foram adicionadas dependências, alteradas regras financeiras nem criado/apagado registros reais.

## Smoke test web reproduzível

Com Python e Playwright (Chromium) disponíveis, execute o servidor Expo web em uma porta local, depois `python tests/mobile-web-smoke.py`. A URL padrão é http://localhost:8082. As variáveis APP_URL, VIEWPORT_WIDTH e BROWSER_EXECUTABLE permitem configurar o teste sem adicionar dependências ao app. O teste usa exclusivamente dados fictícios em memória.

Validação desta revisão: TypeScript, ESLint, 4 testes de backup, empacotamento JavaScript Android e smoke test web completo em 360 e 320 px passaram. Foram conferidos visualmente os cartões do início em 360 px. Não foi testado em aparelho Android físico.
