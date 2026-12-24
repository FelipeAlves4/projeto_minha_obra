# Fase 12 — Uso diário mais fácil

Botão voltar do Android, datas com Hoje/Ontem, ações secundárias com aparência própria, aviso do que falta para salvar, confirmação ao salvar e lembrete de cópia de segurança. Sem migração, mudança de cálculo ou dependência nova; pode ir por OTA sobre um APK já instalado.

A data da última cópia fica em `ultima-copia.txt`, fora do SQLite, e só é gravada quando o usuário confirma que guardou o arquivo.

Limite conhecido: tocar em uma aba ou em "‹ Início" ainda descarta o formulário aberto sem perguntar.

## Testar no Android (não testado em aparelho)
- [ ] Voltar em cada formulário: vazio fecha; preenchido pergunta "Sair sem salvar?".
- [ ] Voltar na tela de uma obra em Contas, de um trabalhador e de um orçamento.
- [ ] Voltar no Início sai do app.
- [ ] Hoje, Ontem e data digitada no teclado numérico.
- [ ] Mensagem na tela ao salvar.
- [ ] Guardar cópia, responder "Sim, guardei", fechar e reabrir: lembrete some.
- [ ] Teclado aberto não cobre o botão Salvar.

Verificações automáticas: `npm run test:ux`, além das anteriores.

## Vínculo Expo e APK de teste
Projeto `@felipealves4/minha-obra` vinculado em 24/12/2026; chave de assinatura Android gerada e guardada no EAS. Primeiro APK `preview` compilado com sucesso (build `2dd8805b-2ad2-4478-94a0-7e6067955c24`). Ainda não instalado em aparelho.
