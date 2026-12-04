# CuteClient Core

Mod Fabric próprio do CuteClient, compilado contra o Minecraft 26.3 oficial (sem Yarn).

## Módulos

- `MinecraftMixin` — título da janela.
- `FramerateLimitTrackerMixin` — cap de FPS quando a janela perde foco.
- `ParticleEngineMixin` — orçamento de partículas.
- `HudMixin` — HUD de FPS, frame time, partículas e RAM.

## Build

```powershell
node tools/build-core.mjs
```

O jar sai em `client/core/build/cuteclient-core-0.2.0.jar` e é instalado em
`client/26.3/mods/`. Depois rode `node setup.mjs` dentro de `client/26.3` para copiar
para a instância.

## Config

`config/cuteclient.properties`:

```properties
particles=4096
unfocused_fps=15
dynamic_fps=true
show_hud=true
hud_x=6
hud_y=6
```

Também aceita override por linha de comando: `-Dcuteclient.hud=false`,
`-Dcuteclient.particles=2048`, etc.
