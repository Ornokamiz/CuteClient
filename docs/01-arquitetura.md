# 01 — Arquitetura do client

## Decisão principal

Não reimplementar o Minecraft do zero. O caminho com melhor relação
performance/risco/legalidade é um client real no modelo Lunar:

```
Launcher próprio (download oficial + auth offline/Microsoft + Java + perfis)
        └── Fabric Loader 0.20.1
              ├── Fabric API
              ├── Stack de mods de performance (open source)
              ├── CuteClient Core (Mixin/ASM próprio)
              ├── Patcher ASM opcional numa cópia local do jar
              └── Configurações, resource pack e JVM/OS tuning por hardware
```

O cliente final é uma **distribuição**: o usuário baixa o jogo oficial da Mojang e o
launcher aplica loader, mods, core, configs e flags. Nada de republicar o JAR.

## Camadas

### 1. Launcher (`client/26.3/launch.cjs`)

- Baixa `version_manifest_v2.json`, version JSON, client.jar, libraries e assets oficiais.
- Seleciona Java por versão (25 para 26.x; 21 para 1.20.5–1.21.x; 17 para 1.18–1.20.4;
  8 para ≤1.16.5).
- Auth:
  - **offline**: nick + UUID offline (MD5 `OfflinePlayer:<nick>`); singleplayer,
    LAN e servidores offline-mode.
  - **Microsoft**: device/browser flow via `msmc`, com refresh token local.
- Aplica perfil Fabric e argumentos JVM calibrados (G1, heap 3–6 GB, string dedup).
- Verifica hashes SHA-1/SHA-256 dos artefatos oficiais.
- `tools/repair-assets.mjs`: valida tamanho/SHA-1 de cada objeto e baixa só o que falta,
  com retry e curl (funciona atrás de proxy).

### 2. Stack de performance

Ordem de impacto esperada no hardware alvo:

1. **Sodium** — renderer de chunks, reduz draw calls e CPU de meshing.
2. **Lithium** — ticks, IA, física, poços de entidades.
3. **C2ME** — geração/carregamento de chunks multi-thread.
4. **FerriteCore** — memória de modelos/estados.
5. **Krypton** — rede (menos alocação e cópia).
6. **ImmediatelyFast** — batching de GUI/entidades.
7. **EntityCulling** — não renderiza entidades ocluídas.
8. **ScalableLux** — engine de luz.
9. **VMP** — tick de jogadores/entidades em rede.
10. **BadOptimizations / MoreCulling / Sodium Extra / Reese's / Cloth Config** — ajustes finos.
11. **Fabric API** — dependências de mods.

Mods sem build 26.3 no momento do levantamento: ModernFix, ThreadTweak, Indium, Exordium,
VulkanMod, Noisium, MemoryLeakFix. Reavaliar por versão.

### 3. CuteClient Core (`client/core`)

Mod Fabric próprio com Mixins, compilado contra o 26.3 oficial (sem mappings Yarn):

| Módulo | Alvo | Efeito |
|---|---|---|
| `MinecraftMixin` | `Minecraft.createTitle` | título “CuteClient 26.3” |
| `FramerateLimitTrackerMixin` | `getFramerateLimit` | cap de 15 FPS quando a janela perde foco |
| `ParticleEngineMixin` | `ParticleEngine.add/tick` | orçamento de partículas (padrão 4096) |
| `HudMixin` | `Hud.extractRenderState` | HUD com FPS, frame time, partículas e RAM |

Config em `config/cuteclient.properties`; também aceita `-Dcuteclient.*` para override.
O core é buildado com `node tools/build-core.mjs` e instalado em `client/26.3/mods/`.

### 4. Patcher ASM (`client/patcher`)

Ferramenta Java/ASM que gera uma cópia local `client/26.3/patched/26.3-cuteclient.jar`:

- troca o branding no `Minecraft.createTitle` diretamente no bytecode;
- reduz o cap de janela minimizada no `FramerateLimitTracker`;
- remove assinaturas antigas do jar (o jar deixa de ser assinado após a edição).

O patcher **não** é necessário para o core funcionar; é uma camada extra para quem quer
um jar local já modificado. O launcher usa a versão oficial + Mixins por padrão.

### 5. JVM / SO

- Java 25 (G1; ZGC fica para benchmark com heap maior).
- Heap inicial = final (`-Xms3G -Xmx6G` no hardware alvo de 16 GB).
- `-XX:+UseG1GC`, `-XX:+ParallelRefProcEnabled`, `-XX:MaxGCPauseMillis=50`,
  `-XX:+UseStringDeduplication`, `-XX:G1HeapRegionSize=8M`.
- Evitar flags mágicas sem medição; cada flag entra com A/B test.
- Próximo passo: perfil automático por GPU/CPU e preferência de GPU no Windows.

## Versionamento

O stack é declarativo por versão (`client/26.3/stack.json`), com lockfile de versões de
mods e hashes. O launcher resolve o stack, baixa e valida. O core tem versão própria
(`cuteclient-core-0.2.0.jar`) e é recompilado contra o jar oficial de cada versão.

## Benchmark

- Mínimo: 3 seeds, 3 execuções, 5 minutos por execução, mesma posição e horário.
- Métricas: FPS médio, 1% low, frame time p95/p99, uso de CPU/GPU, heap, GC pauses,
  chunks carregados, tempo de startup e de entrada no mundo.
- Baseline: vanilla + Fabric API; depois cada mod isolado; depois stack completa.
- Sem benchmark não entra mod/flag no stack.
