# Fase 02 — Clientes e obras
Migration 3 adiciona clientes e obras com FK obrigatória. Cadastro e edição, busca, conclusão e reabertura sem excluir histórico. Home lista até três obras ativas. Telefone e endereço opcionais. Prévia web usa memória. Nenhuma dependência nova.

Validação: perfil e biometria preservados; criar cliente, criar duas obras vinculadas, editar cliente e obra, buscar, concluir e reabrir, reiniciar e conferir registros. Executar typecheck, lint e expo-doctor. Não utilizar dados reais antes de backup validado. Ainda não há compras, pagamentos nem exclusão de cadastros. APIs SDK 58 não verificadas externamente e execução nativa pendente.
