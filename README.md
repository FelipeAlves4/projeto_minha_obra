# MinhaObra

Aplicativo simples de controle de obras, materiais, diárias, pagamentos e orçamentos para Android. Desenvolvido com Expo, React Native e SQLite. Os registros ficam no aparelho; não é necessária uma hospedagem, banco de dados remoto ou assinatura para utilizar o aplicativo instalado.

## Identidade visual

A marca oficial é a logo de trabalhador sobre o telhado, em preto e laranja. Consulte [DESIGN.md](DESIGN.md), a [prancha da marca](assets/brand/brand-sheet.png) e [fase 11 — continuidade](docs/PHASE-11.md).

## Desenvolvimento

Na branch `feat/mobile-foundation`:

```bash
npm ci
npx expo start --clear
```

A prévia web é somente para testes visuais e usa armazenamento em memória. No Android, os registros ficam em SQLite. O Expo Go usa um armazenamento separado do APK final.

## Verificações

```bash
npx tsc --noEmit
npx expo lint
npm run test:backup
npm run test:ux
node --test tests/finance.test.cjs
npm run test:release
npm run test:updates
npx expo install --check
```

O teste SQLite usa Node.js 24. Veja [fase 08](docs/PHASE-08.md) para o teste de navegação web.

## APK Android

A configuração `eas.json` inclui perfis `preview` e `family` para APK independente do Expo Go e atualizações OTA. **Antes de compilar, vincule o projeto à sua conta Expo com `npx eas-cli@latest update:configure` e rode `npm run check:ota`.** Leia [fase 10 — atualizações e marca](docs/PHASE-10.md) e [fase 09 — instalação Android](docs/PHASE-09.md) para transferir dados de teste com segurança.

## Privacidade e cópias

Use Ajustes → Cópia de segurança para guardar os dados em um local seguro fora do aplicativo. O arquivo JSON não é criptografado e a recuperação só é permitida em instalação sem registros. A configuração de Android desabilita o backup automático do app; a cópia manual é importante. Não desinstale o app ou limpe seus dados antes de conferir uma cópia recuperável.

O projeto ainda precisa dos testes físicos de instalação, compartilhamento, PDF, biometria e recuperação antes do uso com dados financeiros reais.
