# CuteClient

Client de performance para Minecraft Java (Fabric 26.3), com foco em FPS, estabilidade e
tempo de frame consistente.

## Recursos

- **Stack Fabric 26.3**: Sodium, Lithium, C2ME, VMP, ScalableLux, FerriteCore, Krypton,
  ImmediatelyFast, EntityCulling, BadOptimizations, MoreCulling, Sodium Extra, Reese's,
  Cloth Config e Fabric API.
- **Core próprio (`cuteclient-core`)**:
  - título de janela;
  - limite de FPS quando a janela perde o foco;
  - orçamento de partículas;
  - HUD com FPS, frame time, partículas e uso de RAM.
- **Launcher desktop (Electron)**:
  - seleção de versão e conta;
  - contas offline e Microsoft;
  - memória, resolução, HUD, partículas e dynamic FPS;
  - console ao vivo, verificação de arquivos e atalhos de pasta.
- **Resource pack** escuro em roxo e rosa.
- **Pipeline reproduzível**: download de mods com hashes, build do core, reparo de assets
  e tuning opcional do Windows.

## Requisitos

- Windows x64
- Node.js 24+
- 16 GB de RAM (recomendado)
- GPU com 4 GB de VRAM
- Java 21+ (ou um JDK em `cache/jdk`)

## Instalação

```powershell
cd client/26.3
npm install
npm run setup

# conta offline (singleplayer, LAN e servidores offline-mode)
node launch.cjs --offline SeuNick

# conta Microsoft (abre o navegador para login)
node launch.cjs --microsoft
```

O primeiro launch baixa assets e libraries oficiais da Mojang. O script
`tools/repair-assets.mjs` valida e repara o asset store com retry e hash SHA-1. O modo
offline é para singleplayer, LAN e servidores offline-mode; servidores online exigem conta
válida.

## Launcher desktop

```powershell
cd launcher
npm install
npm start
```

Ou use o `CuteClient.cmd` na raiz. Para gerar o `.exe` portátil:

```powershell
cd launcher
npm run build
```

O executável sai em `launcher/dist/CuteClient-0.1.0-portable.exe`. Coloque-o na raiz do
projeto (ao lado de `client/`) para ele encontrar o motor e o cache do Java.

## Build

```powershell
node tools/build-core.mjs
node tools/patch-client.mjs
```

Tuning opcional do Windows (dry-run por padrão; use `-Apply` para aplicar):

```powershell
powershell -ExecutionPolicy Bypass -File tools/windows-tune.ps1
powershell -ExecutionPolicy Bypass -File tools/windows-tune.ps1 -Apply
```

Isso coloca o plano de energia em alto desempenho e registra `java.exe`/`javaw.exe` como
preferência de GPU de alto desempenho. Use `-Revert` para remover a preferência.

## Estrutura

```
brand/                  logo, banner e ícone
client/core/            mod Fabric próprio (Mixin): branding, FPS, partículas, HUD
client/patcher/         patcher ASM para uma cópia do jar oficial
client/26.3/            stack, resource pack, launcher e setup
  auth.cjs              offline + Microsoft (msmc)
  launch.cjs            launcher com perfis e flags JVM
  mods/                 jars baixados + cuteclient-core (não versionados)
  game/                 instância local (não versionada)
  patched/              jar otimizado gerado localmente (não versionado)
  resourcepacks/        resource pack escuro
  stack.json            lockfile dos mods com URLs e hashes
launcher/               app desktop Electron (UI, contas, versões, settings, console)
docs/                   escopo, arquitetura, achados e roadmap
tools/                  download, build do core/patcher, assets e tema
```

## Stack 26.3

O lockfile completo está em [`client/26.3/stack.json`](client/26.3/stack.json).
Mods sem build 26.3 no levantamento: ModernFix, ThreadTweak, Indium, Exordium, VulkanMod,
Noisium, MemoryLeakFix. Serão reavaliados por versão.

## Roadmap

1. Baseline e harness de benchmark (FPS, 1% low, frame time p95/p99, GC).
2. A/B por mod, por flag JVM e por patch do core.
3. Mais módulos próprios: scheduler de chunks, culling de entidades/block entities,
   orçamento de frame adaptativo e perfil automático por hardware.
4. Launcher de produção: auto-update de stacks, assinatura de builds e instalador portátil.
5. Cobertura 1.21.8, 1.20.1, 1.16.5, 1.12.2 e 1.8.9.

## Limites legais

CuteClient não redistribui o client.jar, assets ou código decompilado da Mojang. O launcher
baixa o jogo oficial do jogador e o patcher só altera uma cópia local. Engenharia reversa é
usada para interoperabilidade e performance. Mods de terceiros mantêm suas licenças
originais. O modo offline não contorna autenticação de servidores online.

## Licença

Código original: MIT. Veja [LICENSE](LICENSE).
