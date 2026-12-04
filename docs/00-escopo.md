# 00 — Escopo, premissas e limites

## Objetivo

1. Fazer engenharia reversa do Minecraft Java em uma matriz de versões que cubra todas
   as eras relevantes (legacy PvP, modding antigo, era moderna e versão atual).
2. Identificar os gargalos reais de CPU, GPU, memória e I/O do client.
3. Construir o client de performance mais rápido possível para o hardware alvo,
   com benchmarks reproduzíveis.

## Hardware de referência

| Item | Valor |
|---|---|
| CPU | 6 núcleos / 12 threads |
| GPU | 4 GB de VRAM |
| RAM | 16 GB |
| SO | Windows 10/11 x64 |

Esse perfil é CPU-bound em chunks e GPU-bound em shaders/entidades. O client precisa
ser rápido nos dois eixos, não só “ter muitos mods”.

## Matriz de versões

- **26.3** — release atual (nova numeração anual), Java 25, JAR não ofuscado.
- **1.21.8 / 1.21.1** — última geração “1.x” com mappings e ecossistema maduro.
- **1.20.1** — base de modpacks e muitos mods de performance.
- **1.16.5** — base legada ainda muito usada.
- **1.12.2 / 1.8.9** — PvP/modding legado.

O manifest tem 929 versões; o pipeline baixa e indexa qualquer uma sob demanda. A análise
profunda prioriza a matriz acima e depois expande.

## Entregáveis

1. `analysis/` — inventário, índices e código decompilado por versão.
2. `docs/` — achados, arquitetura, benchmarks e decisões.
3. `client/` — distribuição Fabric com mods de performance + mods próprios.
4. Launcher/instalador que baixa o jogo oficial e aplica o stack.
5. Relatório de ganho por versão/hardware.

## Não objetivos

- Não redistribuir client.jar, assets ou código decompilado da Mojang.
- Não contornar autenticação, licenças ou EULA.
- Não instalar plugins de terceiros sem revisão e aprovação.
- Não prometer “o melhor client do mundo” sem benchmark; a meta é ser mensuravelmente
  superior ao baseline vanilla no hardware alvo.
