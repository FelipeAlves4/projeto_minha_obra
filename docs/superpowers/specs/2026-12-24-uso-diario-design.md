# Uso diário mais fácil (fase 12)

Aprovado por Felipe em 24/12/2026. Usuário final: o pai, chefe de obras.

## Objetivo
Menos tropeços no registro do dia a dia, sem mudar marca, cálculos, esquema SQLite ou dependências. Compatível com atualização OTA.

## Abordagens consideradas
- **A (escolhida):** consertar o uso mantendo o visual.
- B: A mais telas separadas no Expo Router. Mexe demais antes do primeiro teste em aparelho.
- C: formulários passo a passo. Mais toques por registro.

## O que muda
1. Botão voltar do Android fecha o passo atual; só no Início sai do app. Formulário preenchido pede confirmação.
2. Datas com botões Hoje e Ontem; digitação só com números.
3. Botões de ação secundária têm aparência diferente das opções de escolha.
4. Formulário diz o que falta para salvar.
5. Confirmação visível (toast do Android e faixa) ao salvar ou falhar.
6. Lembrete no Início a cada 3 semanas sem cópia confirmada, com "Lembrar depois". A data fica em um arquivo próprio, fora do banco; só é gravada quando o usuário confirma que guardou a cópia.

## Fora do escopo
Toques em abas e em "‹ Início" continuam descartando o formulário aberto. Navegação por rotas, APK e vínculo Expo.
