# Fase 11 — identidade oficial

Felipe escolheu o trabalhador no telhado, escada e sol laranja como marca definitiva. O PNG aprovado foi preservado em assets/brand/official-source.png; as versões empilhada, horizontal clara e escura, ícones nativos, splash, favicon e prancha são derivados. O nome original mantém sua tipografia; a variante escura usa letras brancas para contraste. A paleta grafite, laranja queimado e creme substitui o verde da fase 10. Veja DESIGN.md.

Mudança estritamente visual: bancos, registros, backup, autenticação, cálculos e canais OTA continuam como antes. O HTML do orçamento recebeu as mesmas cores.

## Entrega para continuidade (Claude Code ou Codex)

- Repositório FelipeAlves4/projeto_minha_obra, branch feat/mobile-foundation.
- Leia AGENTS.md, README.md, DESIGN.md e docs/PHASE-10.md.
- Expo SDK 58, React Native, armazenamento local SQLite. Prévia web usa armazenamento em memória.
- Preserve acesso offline, baixo custo, usabilidade (usuário final é o pai de Felipe, chefe de obras), proteção dos dados e o identificador com.felipealves.minhaobra.
- Antes de mudar qualquer lógica financeira ou esquema SQLite: avaliar os testes, dados existentes, migrações e backup. Não introduzir backend pago, nova autenticação online ou sincronização sem necessidade.
- Prioridade: validar uma primeira instalação Android real, compartilhamento de orçamento e resumo pelo WhatsApp, armazenamento offline, backup/restauração e captura de uma atualização OTA.
- Ao revisar a UI, priorizar alvos grandes, legibilidade, contraste, feedback sucinto e poucos passos. Não redesenhar a marca oficial.
- Para testar OTA: vincular conta Expo, construir APK preview e publicar uma melhoria compatível apenas no canal preview; family depois da aprovação.
- A mudança de ícone/splash é nativa: exige um novo APK; não será aplicada apenas via OTA. Não mexer na assinatura/package; incrementar versionCode se houver APK anterior publicado.
- Não publicar automaticamente, não habilitar planos pagos e não inventar credenciais. Documentar resultados e pendências.

## Verificações
Execute lint, TypeScript, test:release, test:backup, test:updates e smoke mobile web antes de entregar alterações. Teste em Android físico antes de usar registros reais.

Nesta revisão: lint e TypeScript aprovados; teste de configuração/PNG aprovado; 7 testes OTA e 4 de backup passaram; smoke web de ponta a ponta em 320 e 360 px aprovado (após reduzir o cabeçalho); export JavaScript Android aprovado. Conferidas visualmente abertura, início e ajustes na prévia web. Contraste laranja de ação/branco 5,78:1, laranja de ação/fundo suave 5,16:1, texto auxiliar/fundo 6,34:1. O SHA-256 do PNG oficial coincide com o arquivo escolhido pelo usuário. APK, splash nativa, ícone no launcher e PDF em dispositivo ainda precisam de teste.
