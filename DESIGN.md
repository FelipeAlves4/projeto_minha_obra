# MinhaObra — identidade visual oficial

A partir da fase 11, a marca oficial é a logo escolhida por Felipe: trabalhador da construção sobre um telhado, escada e sol laranja. A antiga casa com visto verde foi substituída. Preserve a arte aprovada em `assets/brand/official-source.png`; não redesenhe a logo ou sua tipografia sem aprovação.

## Paleta

| Token | Cor | Uso |
|---|---|---|
| primary / text | #272522 | Grafite: cabeçalhos, leitura e números |
| orange | #F49A25 | Laranja da identidade, destaque decorativo |
| accent | #A54C00 | Laranja escuro para botões e links legíveis |
| soft | #FFF0DC | Fundo de ícones, abas ativas e avisos |
| surface | #FAF7F2 | Fundo geral quente |
| white | #FFFFFF | Cartões e formulários |
| muted | #625A51 | Texto auxiliar |
| line | #E5DED4 | Bordas e separadores |

O laranja vivo não é usado em textos pequenos sobre branco. O laranja escuro com branco tem contraste superior a 4,5:1. As cores oficiais estão em `src/theme/minha-obra.ts`.

## Aplicação

- Abertura e desbloqueio: logo empilhada, preto e laranja, em fundo claro.
- Cabeçalho: versão horizontal, símbolo em base clara e nome branco no grafite.
- Ícone do aplicativo: símbolo sem letras e centralizado no recorte seguro.
- Documentos: cabeçalho grafite, faixa laranja e total em fundo suave.
- Fonte nativa para controles e texto (respeitar ampliação); preservar as letras originais da logo.
- Texto principal 16 sp, títulos 22–28 sp, valores em destaque; alvos de toque de pelo menos 48 dp; botões principais 56 dp.
- Ícones acompanhados de rótulos em português; não depender somente de cor para indicar estado.
- Não aumentar a complexidade dos fluxos. Priorizar anotar compra, diária, orçamento e acertar contas.

## Arquivos e reprodução

- `assets/brand/official-source.png`: PNG aprovado, transparente, preservado integralmente.
- `logo-stacked.png`, `logo-light.png`, `logo-dark.png` e `wordmark-*.png`: versões derivadas da arte.
- `assets/brand/brand-sheet.png`: prancha de identidade para portfólio.
- `assets/images/minhaobra-*.png`: ícone, favicon, splash, adaptativo e monocromático.
- `bash scripts/generate-brand.sh`: regenera derivados com ImageMagick 7; opcionalmente informe fontes Manrope locais pelas variáveis MINHAOBRA_SHEET_FONT e MINHAOBRA_SHEET_REGULAR (apenas para a prancha).

Consulte [fase 11](docs/PHASE-11.md) e [fase 10](docs/PHASE-10.md). Configuração de atualizações remotas permanece; não usar dados reais antes de validar o APK e recuperação de backup no aparelho.
