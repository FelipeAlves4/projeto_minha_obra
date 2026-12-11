# Proteção local — fase 01C

Migration 2 preserva o perfil existente e adiciona a preferência protected, inicialmente desativada. Ativar e desativar exigem confirmação pelo sistema operacional. O aplicativo solicita confirmação ao abrir com proteção ativa e bloqueia ao sair do primeiro plano, exceto durante a própria solicitação de autenticação. Cancelamento não libera a interface. A prévia web não oferece proteção.

Esta é uma barreira de interface, não criptografia do banco nem garantia de proteção de snapshots do sistema, backups ou dispositivos comprometidos. Se a credencial deixar de estar disponível, o aplicativo permanece bloqueado; não apagar dados para recuperar acesso. Recuperação e backup precisam ser planejados antes de uso real.

Validar em Android: migração do perfil anterior, ativação, cancelamento, desbloqueio correto, bloquear agora, sair e retornar, reiniciar, desativar com confirmação, aparelho sem credenciais. Verificar comportamento do fallback e do prompt em APK independente. Executar typecheck, lint e expo-doctor localmente. APIs do SDK 58 e comportamento nativo ainda não verificados neste ambiente.
