# Fase 09 — Marca e instalação Android

> Registro histórico: a identidade visual verde foi substituída pela oficial preta e laranja na [fase 11](PHASE-11.md). Os procedimentos de instalação e atualização continuam válidos; consulte DESIGN.md para a marca atual.


**Atualização:** consulte a [fase 10](PHASE-10.md) antes do primeiro APK; agora a vinculação OTA é obrigatória.

## O que foi preparado

- Nome visível no celular: MinhaObra.
- Ícone original: casa branca e marca de verificação verde-clara sobre verde profundo, com variante adaptativa e monocromática para Android.
- Tela de abertura, desbloqueio e favicon com identidade correspondente.
- Identificador Android: `com.felipealves.minhaobra`. Preserve esse identificador depois da primeira instalação para que atualizações possam ser aplicadas.
- Versão inicial: 1.0.0, versionCode 1.
- Perfil `preview` da configuração Expo Build gera um APK de instalação interna; não é um development client e não requer Metro/Expo Go durante o uso.
- Sem publicação na Play Store e sem serviço pago contratado.

## Primeira compilação em nuvem

Na conta Expo pessoal, use o plano gratuito se houver cota de builds disponível. A documentação informa que o plano Free oferece uma quantidade limitada de builds de baixa prioridade, renovada mensalmente. Se a cota acabar, aguarde a renovação; não selecione um plano pago para este projeto.

Abra o terminal na pasta do repositório, confirme que está na branch correta e execute:

```bash
git pull origin feat/mobile-foundation
npm ci
npx eas-cli@latest login
npx eas-cli@latest update:configure
npm run check:ota
npx eas-cli@latest build --platform android --profile preview
```

Na primeira execução, permita a criação/vinculação do projeto Expo **na sua conta** e a geração de uma nova keystore Android pelo EAS, caso ainda não exista nenhuma para este aplicativo. Não inclua senha, token, keystore ou credentials.json no GitHub. O EAS pode gravar extra.eas.projectId no app.json; depois de conferir que corresponde ao seu projeto, salve apenas essa configuração pública no GitHub.

Assim que o build terminar, abra o link do APK no Android, baixe o arquivo e permita a instalação pelo aplicativo usado para baixar, se o Android pedir. Não é necessário manter o computador ligado após a instalação. Não é necessário publicar na Play Store.

**Importante:** guarde a chave de assinatura de forma segura. Para instalar uma atualização sem desinstalar, será necessário usar o mesmo package e a mesma chave de assinatura. Aumente android.versionCode a cada nova versão distribuída e mantenha expo.version e package.json coerentes. Mantenha uma cópia do APK testado e um backup dos registros antes de atualizar.

## Alternativa local

Expo Build local é oficialmente suportado em Linux e macOS; no Windows, WSL pode funcionar, mas não tem suporte oficial. Requer Android SDK, JDK, ferramentas de compilação e credenciais de assinatura. Com o ambiente devidamente configurado, use:

```bash
npx eas-cli@latest build --platform android --profile preview --local
```

Esta opção evita a fila de compilação em nuvem, mas não elimina a configuração local. Não é necessário para o primeiro teste pelo EAS gratuito.

## Transferir dados do Expo Go

O APK tem armazenamento separado do Expo Go. Não espere que cadastros de teste apareçam automaticamente. No Expo Go, faça uma cópia em Ajustes e salve fora do app; instale o APK, configure seu nome, recupere a cópia antes de inserir registros e confira os totais. Não apague a origem antes de confirmar a recuperação.

O Android não fará backup automático deste aplicativo por configuração de privacidade; a cópia manual precisa ser guardada em um local pessoal seguro. A cópia exportada não é criptografada.

## Checklist de aceitação no aparelho

- [ ] O app instala, aparece como MinhaObra e abre sem Expo Go.
- [ ] Com modo avião, cadastrar cliente, obra, compra e diária fictícios.
- [ ] Fechar totalmente e reabrir: registros e saldos preservados.
- [ ] Registrar recebimento/pagamento e conferir os totais.
- [ ] Gerar PDF de orçamento, conferir páginas e abrir compartilhamento (o WhatsApp requer conexão para enviar).
- [ ] Ativar proteção, sair e voltar ao app; verificar desbloqueio.
- [ ] Guardar backup externo e recuperar em outra instalação de teste sem registros.
- [ ] Tentar recuperação sobre banco com dados: recusa sem perda.
- [ ] Testar atualização assinada sem desinstalação; confirmar persistência.
- [ ] Testar fonte ampliada e navegação com teclado aberto.

Docs consultadas: https://docs.expo.dev/versions/v58.0.0/config/app/ · https://docs.expo.dev/build-reference/apk/ · https://docs.expo.dev/eas/json/ · https://docs.expo.dev/build-reference/local-builds/ · https://docs.expo.dev/billing/plans/

## Resultado da validação na entrega

- TypeScript, ESLint, verificação de compatibilidade do Expo, teste de configuração de release e quatro testes SQLite de backup passaram.
- Expo prebuild Android executado em uma cópia descartável: conferidos app_name, package, versionCode, allowBackup=false, ícones do launcher e arquivos do splash.
- Bundle JavaScript Android gerado com sucesso.
- EAS CLI consultado: não há sessão Expo autenticada neste ambiente. Android SDK também não está instalado. Nenhum APK foi gerado, assinado ou publicado aqui; nenhuma cobrança foi feita. A primeira compilação requer o login do proprietário do projeto.
- Smoke test web de ponta a ponta passou em 360 px; tela de boas-vindas conferida visualmente com a nova marca.
