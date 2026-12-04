# 03 — Roadmap

## Fase 0 — Fundação (concluída)

- [x] REA registrado e ativo no OpenCode.
- [x] JDK 25 portátil, Vineflower 1.12.0.
- [x] Manifest oficial (929 versões) e version JSON do 26.3.
- [x] client.jar 26.3 extraído e indexado (11.383 classes).
- [x] Levantamento do ecossistema de mods para 26.3.

## Fase 1 — Análise estática (em andamento)

- [ ] Decompilar 26.3 completo.
- [ ] Mapear hot paths de render, chunk, tick, partículas, luz e rede.
- [ ] Comparar arquitetura entre 26.3, 1.21.8, 1.20.1, 1.16.5, 1.12.2, 1.8.9.
- [ ] Gerar relatório de oportunidades com arquivo/classe/linha.

## Fase 2 — Baseline e benchmark

- [ ] Launcher mínimo de desenvolvimento (baixa versão oficial + Fabric).
- [ ] Harness de benchmark (seeds, posições, métricas, logs).
- [ ] Baseline vanilla 26.3 no hardware alvo.
- [ ] Baseline Fabric API.
- [ ] A/B por mod e por flag JVM.

## Fase 3 — Stack de performance

- [ ] Lockfile de mods 26.3 com hashes.
- [ ] Configs por hardware (GPU de 4 GB / 16 GB RAM).
- [ ] Medir stack completa e remover o que não der ganho.
- [ ] Repetir para 1.21.8 e 1.20.1.

## Fase 4 — Mods próprios

- [ ] Scheduler dinâmico de chunks.
- [ ] Culling configurável.
- [ ] Orçamento de frame.
- [ ] Perfil automático por hardware.
- [ ] HUD de instrumentação.

## Fase 5 — Distribuição

- [ ] Launcher/instalador.
- [ ] Atualização e rollback de stacks.
- [ ] Assinatura/checksums.
- [ ] Documentação para usuário final.

## Fase 6 — Cobertura multi-versão

- [ ] 1.21.8, 1.20.1, 1.16.5, 1.12.2, 1.8.9.
- [ ] Matriz de mods por versão.
- [ ] Relatório comparativo de ganho.

## Critérios de aceite

- Ganho mensurável de 1% low e frame time p99 sobre vanilla no hardware alvo.
- Nenhuma regressão de estabilidade em 3 seeds × 3 execuções.
- Stack reproduzível por lockfile e hashes.
- Nada de redistribuir artefatos da Mojang.
