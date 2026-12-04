# 02 — Achados: Minecraft 26.3

## Identidade

| Campo | Valor |
|---|---|
| Versão | 26.3 (release) |
| Data | 2026-09-15 |
| client.jar | 41.483.720 bytes |
| Java exigido | 25 (`java-runtime-epsilon`) |
| Main class | `net.minecraft.client.main.Main` |
| Bibliotecas | 114 |
| Asset index | 34 |

## Descoberta central: fim da ofuscação

O client.jar do 26.3 contém nomes legíveis:

- `net/minecraft/client/Minecraft.class`
- `net/minecraft/client/renderer/LevelRenderer.class`
- `net/minecraft/client/renderer/chunk/SectionCompiler.class`
- `net/minecraft/world/level/chunk/ChunkAccess.class`
- `com/mojang/blaze3d/...`

Não há `client_mappings` no version JSON — não é preciso. Versões antigas (1.21.8,
1.20.1, 1.16.5) continuam ofuscadas e com mappings oficiais; 1.12.2 e 1.8.9 não têm
mappings no manifest.

## Inventário do JAR

| Tipo | Quantidade |
|---|---|
| Classes | 11.383 |
| JSON | 15.699 |
| PNG | 3.965 |
| NBT | 1.511 |
| `.mcmeta` | 221 |
| Fragment shaders (`.fsh`) | 42 |
| Vertex shaders (`.vsh`) | 30 |
| GLSL | 17 |

Pacotes com mais classes: `world.level.block` (410), `util.datafix.fixes` (305),
`network.protocol.game` (252), `client.particle` (230), `util` (187),
`server.commands` (164), `world.entity` (159), `client.renderer.entity` (157).

## Ecossistema 26.3 (levantamento Modrinth)

Com build para 26.3 no momento da consulta:

- Sodium `mc26.3-0.9.4-beta.2` (Fabric e NeoForge)
- Lithium `mc26.3-0.26.4-fabric`
- C2ME `0.4.2-alpha.0.126+26.3`
- VMP `0.2.0+beta.7.238+26.3`
- ScalableLux `0.3.0-alpha.0.7+26.3`
- FerriteCore `9.0.0-fabric`
- Krypton `0.3.2`
- EntityCulling `1.12.2`
- ImmediatelyFast `1.17.1+26.3`
- BadOptimizations `3.0.1`
- MoreCulling `1.9.2`
- Sodium Extra `mc26.3-0.9.7-beta.2+fabric`
- Reese's Sodium Options `mc26.3-2.2.7-beta.2+fabric`
- Fabric API `0.169.0+26.3`
- Mod Menu `21.0.2`
- Cloth Config `26.3.161` (dependência do MoreCulling)

Sem build 26.3 na consulta: ModernFix, ThreadTweak, Indium, Exordium, VulkanMod,
Noisium, MemoryLeakFix, Particle Core (tem 26.2), Clumps (só NeoForge).

## Resource packs no 26.3

O 26.3 usa o novo formato com major/minor (`DetectedVersion`: recurso `97.1`, data `121.0`).
O campo antigo `pack_format` só vale até 64. Para o CuteClient:

```json
{
  "pack": {
    "description": "§dCuteClient §8- §5fps §7& §dpink",
    "min_format": [ 97, 1 ],
    "max_format": [ 97, 1 ]
  }
}
```

Usar `pack_format: 64` ou `supported_formats` faz o jogo remover o pack como incompatível.

## Pontos de patch usados pelo core

| Alvo | Assinatura | Uso |
|---|---|---|
| `net.minecraft.client.Minecraft` | `private String createTitle()` | branding da janela |
| `com.mojang.blaze3d.platform.FramerateLimitTracker` | `public int getFramerateLimit()` | cap de FPS sem foco |
| `net.minecraft.client.particle.ParticleEngine` | `public void add(Particle)` / `tick()` | orçamento de partículas |
| `net.minecraft.client.gui.Hud` | `extractRenderState(GuiGraphicsExtractor, DeltaTracker)` | HUD de performance |

O 26.3 trocou o HUD para um sistema de extração (`GuiGraphicsExtractor` + render states),
então desenhar HUD via `DrawContext` antigo não funciona. O mixin usa `graphics.fill` e
`graphics.text` no TAIL da extração do HUD.

## Fabric

- Loader estável: `0.20.1`.
- `meta.fabricmc.net` lista 26.3 e snapshots 26.4.
- Yarn mappings para 26.3: 0 resultados (coerente com o fim da ofuscação).
- Sodium e Iris têm builds Fabric e NeoForge para 26.3.

## Arquitetura de renderer observada

O pacote `client.renderer.chunk` do 26.3 mostra uma arquitetura moderna:

- `SectionCompiler` — compila seções de chunk.
- `CompiledSectionMesh` — mesh compilada.
- `RenderSectionRegion` / `RenderRegionCache` — regiões de render.
- `ChunkSectionsToRender` com variantes `DrawSeparate` e
  `GpuMultiDrawIndexedIndirect` — multi-draw indireto.
- `ChunkSectionLayer` / `ChunkSectionLayerGroup` — separação por camada.

Isso indica que o vanilla 26.3 já incorporou parte das ideias de renderers modernos;
o ganho do Sodium tende a ser menor que em versões antigas, mas ainda relevante em
GPU fraca e muitos chunks. A análise decompilada vai quantificar.

## Próximos passos de análise

1. Concluir a decompilação e medir complexidade de `LevelRenderer`, `SectionCompiler`,
   `ClientChunkCache`, `GameRenderer`, `ParticleEngine`, `EntityRenderDispatcher`.
2. Comparar 26.3 com 1.21.8/1.20.1/1.16.5/1.12.2/1.8.9 (arquivos, classes, hot paths).
3. Instrumentar runtime (F3 + profiler + JFR) para confirmar hot paths no hardware alvo.
4. Só então definir os mods próprios e o stack final.
