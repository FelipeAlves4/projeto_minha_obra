# Uso diário mais fácil Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans.

**Goal:** Reduzir tropeços no registro diário.
**Architecture:** Regras puras testadas com `node --test`; efeitos de plataforma em `src/services` com variante `.web`; painéis só consomem.
**Tech Stack:** Expo SDK 58, React Native 0.88, sem dependências novas.
**Spec:** ../specs/2026-12-24-uso-diario-design.md

## Global Constraints
- Sem migração SQLite, sem mudar cálculos, sem dependências, textos em pt-BR, alvos de 48 dp ou mais.

## Review Focus
- Voltar durante gravação ou restauração: ignorado.
- Voltar em um painel fecha o painel antes de ir ao Início (ordem dos ouvintes).
- Apagar dígitos da data não trava na barra.
- Menu de compartilhamento cancelado não conta como cópia feita.
- Arquivo de lembrete ausente ou corrompido vale como "nunca".

## Tasks
1. **Regras puras** (`tests/ux.test.cjs`): `maskDate(text): string`, `yesterday(): string` em `purchase-types.ts`; `missingText(list): string` em `src/utils/form.ts`; `backupReminder(last: string|null, today: string, hasRecords: boolean): string|null` em `src/services/backup-reminder-core.ts`. Teste falha, implementa, passa.
2. **Voltar:** `useAndroidBack(onBack: () => boolean)` e `confirmDiscard(dirty, discard)` em `src/services/back.ts`; registrar em `index.tsx` e nos cinco painéis.
3. **Datas:** `src/components/ui/date-field.tsx` em compras, contas e equipe.
4. **Botões e avisos:** `SecondaryButton`, `Notice`, `notify(message)`; texto "Para salvar, falta: ..." nos formulários.
5. **Backup:** `loadLastBackup()/markBackup()`; confirmação em Ajustes; cartão no Início.
6. **Verificação:** tsc, lint, todos os testes, export web, smoke a 360 px, conferência visual.
