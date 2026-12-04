# CuteClient Patcher

Patcher ASM opcional que gera uma cópia local do jar oficial com:

- branding `CuteClient` no `Minecraft.createTitle`;
- cap de 5 FPS para janela minimizada no `FramerateLimitTracker`;
- remoção das assinaturas antigas (o jar deixa de ser assinado após a edição).

O launcher normal **não** usa esse jar; ele roda o oficial + `cuteclient-core` via Mixin.
O patcher existe para quem quer uma cópia local já modificada e para evolução futura de
patches estáticos.

```powershell
node tools/patch-client.mjs
```

Saída: `client/26.3/patched/26.3-cuteclient.jar` (não versionado).

O código da Mojang não é redistribuído; o patcher só altera o jar que o usuário baixou.
