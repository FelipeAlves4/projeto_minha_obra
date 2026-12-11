# MinhaObra — modelo local

## Migration 1
Banco minha-obra.db, SQLite local. Tabela local_profile com ID único 1 e nome obrigatório de 1 a 60 caracteres. A presença do registro representa onboarding concluído. PRAGMA user_version controla a evolução. Inicialização transacional, foreign keys habilitadas e WAL. Nenhuma exclusão automática diante de falhas. Gravações parametrizadas.

A prévia web utiliza somente memória, não SQLite persistente. Android é o alvo de validação. Não existe criptografia adicional nem backup nesta fase; não inserir informações financeiras reais.

## Validação manual
1. Abrir o app e concluir onboarding com nome de teste.
2. Fechar completamente e reabrir o mesmo projeto Expo Go: deve abrir a home com o nome salvo.
3. Verificar que nome vazio não avança e que cliques repetidos não criam múltiplos perfis.
4. Executar npx tsc --noEmit, npx expo lint e npx expo-doctor no ambiente local.
5. Validar abertura offline em APK independente quando disponível (Expo Go depende do servidor de desenvolvimento).

A autenticação local foi instalada, mas não ativada nesta revisão. Clientes, obras e valores monetários serão adicionados por migrations futuras.
