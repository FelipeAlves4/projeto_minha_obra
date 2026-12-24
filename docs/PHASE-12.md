# Fase 12 — Uso diário mais fácil

Botão voltar do Android, datas com Hoje/Ontem, ações secundárias com aparência própria, aviso do que falta para salvar, confirmação ao salvar e lembrete de cópia de segurança a cada 3 semanas, com "Lembrar depois". Sem migração, mudança de cálculo ou dependência nova; pode ir por OTA sobre um APK já instalado.

A data da última cópia fica em `ultima-copia.txt`, fora do SQLite, e só é gravada quando o usuário confirma que guardou o arquivo.

Com mais de 3 obras, compra e diária mostram só a obra escolhida, com "Escolher obra" e busca (ignora acentos). Na aba Obras os cartões são compactos, abrem com um toque e as concluídas ficam em uma seção separada.

Limite conhecido: tocar em uma aba ou em "‹ Início" ainda descarta o formulário aberto sem perguntar.

## Testar no Android (não testado em aparelho)
- [ ] Voltar em cada formulário: vazio fecha; preenchido pergunta "Sair sem salvar?".
- [ ] Voltar na tela de uma obra em Contas, de um trabalhador e de um orçamento.
- [ ] Voltar no Início sai do app.
- [ ] Hoje, Ontem e data digitada no teclado numérico.
- [ ] Mensagem na tela ao salvar.
- [ ] Guardar cópia, responder "Sim, guardei", fechar e reabrir: lembrete some.
- [ ] Teclado aberto não cobre o botão Salvar.
- [ ] Com 10 obras: escolher a obra pela busca em uma compra e em uma diária, com o teclado aberto.
- [ ] Voltar com a lista de obras aberta fecha só a lista.
- [ ] Aba Obras: abrir um cartão, editar, concluir, abrir "Obras concluídas" e reabrir.

Verificações automáticas: `npm run test:ux`, além das anteriores.

## Vínculo Expo e APK de teste
Projeto `@felipealves4/minha-obra` vinculado em 24/12/2026; chave de assinatura Android gerada e guardada no EAS. Primeiro APK `preview` compilado com sucesso (build `2dd8805b-2ad2-4478-94a0-7e6067955c24`). Ainda não instalado em aparelho.

## Total do cliente (mudança de regra em relação à fase 05)
Por decisão do Felipe (24/12/2026), o cliente paga: materiais adiantados pendentes + máximo(0, mão de obra do responsável + diárias dos ajudantes − recebido). Antes, as diárias eram só custo interno. A diária é cobrada pelo mesmo valor pago ao ajudante. A mensagem ao cliente mostra uma única linha "Mão de obra", sem nomes nem valores de diária. A mão de obra do responsável pode ser valor fechado ou dias × valor por dia. Sem migração: nada no banco mudou.

Atenção: em obra de preço fechado que já inclua os ajudantes, lançar o preço inteiro em "Minha mão de obra" e também anotar diárias cobra os ajudantes duas vezes; lance só a parte do responsável.

- [ ] Obra com R$ 600 de material, R$ 500 de diárias e R$ 600 de mão de obra: total R$ 1.700.
