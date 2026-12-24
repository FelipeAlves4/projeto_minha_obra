# Fase 06B — PDF local
O script scripts/enable-quote-pdf.cjs prepara a integração após instalação de expo-print e expo-sharing pelo instalador do Expo. Não altera o lockfile nem adivinha versões. Execute:
```sh
npx expo install expo-print expo-sharing
node scripts/enable-quote-pdf.cjs
npx tsc --noEmit
npx expo-doctor
npx expo start --clear
```
O botão de PDF é habilitado somente depois da execução do script. A geração usa HTML escapado, A4 e compartilhamento nativo. O arquivo temporário fica no cache do aplicativo; limpeza automática ainda não implementada. Compartilhar não altera status da proposta. A prévia web mantém apenas texto.
Valide orçamento com múltiplas páginas, caracteres especiais, totais, cancelamento, ocultação de valores, WhatsApp e reabertura. Não há garantia de paginação até teste físico. APIs do SDK não verificadas neste ambiente. Não usar dados reais até backup validado.

Atualização na fase 07: as dependências foram instaladas pelo Expo CLI e o script foi executado no repositório. O botão já está integrado ao código; não é necessário rodar o script novamente. A geração e o compartilhamento ainda precisam ser testados no aparelho físico.
