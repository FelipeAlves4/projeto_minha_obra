# Fase 07 — Cópia de segurança local

Em Ajustes → Cópia de segurança, o usuário pode guardar um arquivo JSON no Drive pessoal ou outro destino disponível no menu de compartilhamento. O app não envia dados automaticamente para servidores. A opção de recuperação abre o seletor de arquivos, apresenta a data e uma contagem de registros, e exige confirmação.

A cópia contém as oito tabelas de negócio do esquema SQLite 7: clientes, obras, compras, equipe, diárias, pagamentos, serviços e orçamentos. A configuração de nome e proteção do aparelho não é importada. O arquivo não é criptografado; compartilhe apenas para armazenamento pessoal seguro. Não envie a clientes.

A exportação usa uma transação para obter uma visão consistente. A restauração é atômica e só pode acontecer em um banco sem registros de negócio. Não apaga, mescla ou substitui registros existentes. São verificadas versão, colunas, valores, datas, referências, diárias duplicadas e totais de orçamento. O limite do arquivo é 10 MiB. Não há recuperação automática ou agendamento. O cache do arquivo exportado pode permanecer temporariamente no aplicativo para que o destino consiga lê-lo.

## Teste antes de utilizar com dados reais

1. Instale as dependências com npm ci e rode npx expo start --clear.
2. Crie registros fictícios em todos os módulos, inclusive uma compra reembolsada, meia diária, pagamento e orçamento.
3. Em Ajustes, guarde a cópia em Drive pessoal e verifique se o arquivo aparece no destino.
4. Tente restaurar a cópia neste mesmo banco: deve recusar sem apagar registros.
5. Em outra instalação sem registros (ou outro aparelho de teste, nunca apague dados reais), configure o nome, escolha a cópia e confirme.
6. Compare as obras, saldos, equipe e orçamentos; feche e reabra o app. Teste arquivo incorreto, cancelamento e proteção do aparelho.
7. Teste o PDF dos orçamentos no Android: caracteres acentuados, várias páginas e compartilhamento no WhatsApp.

Testes de regras e transações com SQLite do Node 24: npm run test:backup. Isso não substitui teste físico do seletor de arquivo, compartilhamento, proteção do aparelho ou renderização PDF.
