# CuteClient 26.3

Instância Fabric de performance com tema dark roxo/rosa.

## Instalação

```powershell
npm install
npm run setup
npm run launch
```

- `setup.mjs` copia os mods de `mods/` para `game/mods/`, instala o resource pack
  em `game/resourcepacks/CuteClient/` e ajusta `game/options.txt`.
- `launch.cjs` usa o Fabric Loader 0.20.1 + Minecraft 26.3 e Java 25 portátil.
- O primeiro launch baixa assets/libraries oficiais; depois abre o jogo.

## Mods

O lockfile `stack.json` lista projeto, versão, URL, tamanho e hashes SHA-1/SHA-512.
Para atualizar:

```powershell
node ../../tools/fetch-mods.mjs 26.3 .
npm run setup
```

## Java

O launcher procura `CUTECLIENT_JAVA`, depois `../../cache/jdk/*/bin/java.exe` e por fim
`java` no PATH. Use Java 25 para 26.3.

## Tema

O resource pack fica em `resourcepacks/CuteClient/`. Para regenerar logo, banner, ícone
e texturas:

```powershell
powershell -ExecutionPolicy Bypass -File ../../tools/build-theme.ps1
```

## Autenticação

O perfil padrão é offline (`CuteDev`) para singleplayer e testes. Para produção,
substitua o objeto `authorization` em `launch.cjs` por um fluxo Microsoft (MSMC) e
nunca versione tokens.
