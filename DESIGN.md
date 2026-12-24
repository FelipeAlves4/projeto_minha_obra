# MinhaObra — direção visual

Referência: clareza financeira e ações rápidas do Nubank, sem copiar marca ou identidade.

- Verde profundo #103C32, fundo branco, textos #171C19.
- Texto principal 16 sp, títulos 22–28 sp, valores 36 sp.
- Alvos de toque de pelo menos 48 dp; botões principais 56 dp.
- Português brasileiro, estados vazios honestos e contraste alto.
- Sem dependências adicionais nesta primeira revisão visual.

## Status
Onboarding com perfil persistido em SQLite no Android; prévia web em memória. Navegação e valores financeiros ainda demonstrativos. Biometria, registros financeiros e backup pendentes. Não utilizar com dados reais. Persistência aguarda validação em dispositivo.

## Validação
Executar npm ci, npx tsc --noEmit e npx expo start. Testar no Android, inclusive fontes ampliadas e teclado aberto. Lint depende da configuração local do Expo. A revisão não foi executada em dispositivo ou compilada pelo autor do commit.

## Revisão da fase 08
A tela inicial separa os dois totais, usa ações em cartões grandes e dá acesso direto ao acerto da obra. Os formulários frequentes abrem sem uma tela intermediária. A identidade verde e os rótulos em português são próprios do MinhaObra; os dados operacionais e backup já existem, com validação física pendente.

## Identidade da fase 09
Marca própria: casa branca com visto verde-claro (#A9E5C7) sobre fundo verde profundo (#103C32), sem texto dentro do ícone. O arquivo adaptativo mantém o símbolo no centro seguro de recorte e a variante monocromática atende aos ícones temáticos do Android. A tela de abertura e desbloqueio usa o mesmo símbolo. Os arquivos PNG são reproduzíveis com scripts/generate-brand.py (Pillow opcional).

## Sistema visual fase 10
Logo horizontal em fundos claros/escuros e wordmarks em assets/brand. Verde profundo #103C32, verde ação #238568 e menta #A9E5C7; fundo #F4F7F4. Manrope Bold para a marca e fonte nativa para leitura acessível. Os atalhos e abas usam ícones de plataforma com texto, não símbolos improvisados. Consulte docs/PHASE-10.md.
