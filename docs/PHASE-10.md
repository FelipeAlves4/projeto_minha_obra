# Fase 10 — Atualizações remotas e identidade visual

> Registro histórico: a identidade visual verde foi substituída pela oficial preta e laranja na [fase 11](PHASE-11.md). Os procedimentos de instalação e atualização continuam válidos; consulte DESIGN.md para a marca atual.


## Atualizações

O módulo expo-updates foi instalado pelo Expo SDK 58. O perfil preview entrega APK no canal preview; o perfil family usa canal separado para o aparelho do pai (após testes). Ambos geram APKs Android. O runtimeVersion usa fingerprint: mudanças que tornam o código nativo incompatível exigem um novo APK. O app não promete aplicar uma atualização incompatível.

O MinhaObra consulta quando é aberto e, durante uma sessão, ao retornar ao primeiro plano após seis horas (ou manualmente nos Ajustes). Uma consulta automática que falhar não interrompe o uso offline. O aviso aparece no Início quando há uma atualização disponível. Download e reinicialização são ações separadas, para não interromper o preenchimento. Depois do download, a atualização também pode ser aplicada no próximo início a frio. Não há notificação push quando o aplicativo está fechado. Não há reinicialização automática iniciada pelo código.

A verificação de atualização não acessa ou exporta os registros SQLite. O modo de desenvolvimento (Expo Go) e a prévia web não realizam OTA. Não é necessário hospedar um backend de dados. O plano Free do Expo inclui limites de build e atualização; confira a cota na conta e não habilite plano pago.

### Vincular antes do primeiro APK

A conta Expo do proprietário ainda não está vinculada neste repositório. Não há projectId inventado. Após puxar a branch, execute:

```bash
npm ci
npx eas-cli@latest login
npx eas-cli@latest update:configure
npm run check:ota
npx eas-cli@latest build --platform android --profile preview
```

O comando update:configure cria ou vincula o projeto e registra extra.eas.projectId e updates.url. Confira que runtimeVersion.policy continua fingerprint, updates.checkAutomatically continua NEVER e os canais de eas.json continuam preview/family. Salve as alterações públicas de configuração no repositório; nunca salve tokens ou chaves. O script eas-build-pre-install bloqueia builds EAS ainda não vinculadas ou com configuração divergente. Ele não interfere no Expo Go.

### Publicar uma melhoria (somente após teste)

```bash
npx eas-cli@latest update --channel preview --environment preview --platform android --message "Melhorias testadas"
```

Instale o APK preview, cadastre dados fictícios, publique uma pequena melhoria JS, abra o app conectado, verifique aviso, baixe, navegue sem reiniciar automaticamente, confirme reinicialização e confira os registros. Teste indisponibilidade de rede, cancelamento/adiamento, proteção e retorno ao primeiro plano. Verifique novamente em modo avião.

Depois da aprovação, gere o primeiro APK para uso real com perfil family (mesma assinatura e package; não instale preview e family simultaneamente no mesmo aparelho sem configurar variantes). Para futuras atualizações aprovadas, publique o mesmo código testado no canal family com --environment production. Nenhuma publicação automática foi realizada.

Nunca publique um rollback para uma versão que não reconheça o esquema SQLite atual. Prefira uma correção para frente; mesmo a recuperação nativa de emergência pode usar código anterior. Faça backup antes das atualizações de banco. A aplicação não oferece proativamente uma diretiva de rollback como atualização normal; é responsabilidade do mantenedor não publicar rollback incompatível.

Alterações de bibliotecas nativas, ícone nativo, SDK ou fingerprint incompatível exigem APK novo, com mesma assinatura e package, versionCode incrementado e backup conferido. Esta fase não implementa detector de APK novo nem instalação silenciosa. O sistema é apenas OTA para atualizações compatíveis com o runtime instalado.

## Identidade

- Símbolo: casa e visto, representando obra organizada e serviço concluído.
- Logo horizontal: símbolo + wordmark MinhaObra, legível sem slogan.
- Paleta: verde profundo #103C32; verde ação #238568; menta #A9E5C7; branco #FFFFFF; fundo #F4F7F4; texto #171C19; secundário #52605A.
- Tipografia: Manrope Bold no wordmark (licença SIL OFL; https://fonts.google.com/specimen/Manrope), fonte nativa nos controles para respeitar o tamanho de texto do sistema.
- Ícones: símbolos de plataforma consistentes, acompanhados de rótulos em português.
- Componentes: botões amplos, cartões arredondados e hierarquia de valores; cabeçalho com logo e navegação inferior com ícones.
- Logo: assets/brand/logo-light.png (fundos claros), logo-dark.png (fundos escuros), wordmark-light.png e wordmark-dark.png; símbolo e ícone adaptativo em assets/images/minhaobra-*.png. Prancha visual para portfólio: assets/brand/brand-sheet.png.
- Reprodução: scripts/generate-brand.py requer Pillow e fonte Manrope Bold local; defina MINHAOBRA_BRAND_FONT para o TTF. Não há necessidade de instalar fonte no celular ou dependência adicional de runtime.

Para portfólio, apresente o problema do trabalho no papel, as telas da solução e resultados reais após piloto. Não utilize informações identificáveis de clientes ou trabalhadores do pai.

## Testes

npm run test:updates testa a máquina de estados com um driver simulado, incluindo erro de rede, ausência de atualização, limitador de consultas, reinício explícito, diretiva de rollback e concorrência. Não valida a transferência OTA real, que depende do vínculo e APK físicos.

Validação desta fase: lint e TypeScript aprovados; 7 testes de atualização e 4 de backup aprovados; checagem de release e dependências Expo aprovada; export Android aprovado; prebuild Android descartável com configuração de teste vinculado aprovado; smoke web completo a 360 e 320 px aprovado. Prévia visual do onboarding e Início conferida em 360 px. Não foi instalado um APK nem transferida uma atualização real.
