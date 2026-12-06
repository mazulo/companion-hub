<div align="center">

<img src="public/icon.svg" width="88" alt="Ícone do Companion Hub" />

# Companion Hub

**Guias de bolso pros jogos que você está jogando.** Feito pra ficar no celular do lado da TV.

[English](README.md) · Português

<img src="docs/images/pt-BR/hero.webp" alt="Abas Guia, Trackers e Atlas no celular" width="900" />

</div>

---

## O que é

O Companion Hub transforma um arquivo JSON num guia que dá pra usar no meio da jogatina: cards curtos pra ir marcando, passos claros quando você precisa, trackers de colecionáveis e um atlas com mapas que dão zoom.

- **Sem backend.** Vira arquivos estáticos e roda de graça na Vercel.
- **Offline.** Adiciona na tela de início e continua funcionando sem sinal.
- **Seu progresso fica com você.** Salvo no navegador e exportável em JSON.
- **Jogo novo em minutos.** Um agente de IA pesquisa o jogo, baixa os mapas e escreve o guia.

## Conteúdo

- [Tour](#tour)
- [Começando](#começando)
- [Instalar no celular](#instalar-no-celular)
- [Deploy na Vercel](#deploy-na-vercel)
- [Adicionar um jogo com agente de IA](#adicionar-um-jogo-com-agente-de-ia)
- [Como funciona](#como-funciona)
- [Formato do guia](#formato-do-guia)
- [Estrutura do projeto](#estrutura-do-projeto)
- [Scripts](#scripts)
- [Para agentes de IA](#para-agentes-de-ia)

## Tour

<table>
  <tr>
    <td width="33%" valign="top">
      <img src="docs/images/pt-BR/guide.webp" alt="Aba Guia com um card aberto" /><br />
      <b>Guia.</b> Fechado, cada card ocupa uma linha. Aberto, mostra onde ir, o passo a passo em ordem e as pegadinhas. Perdíveis aparecem em vermelho, antes do ponto sem volta.
    </td>
    <td width="33%" valign="top">
      <img src="docs/images/pt-BR/trackers.webp" alt="Aba Trackers com radar de perdíveis e contadores" /><br />
      <b>Trackers.</b> Contadores, checklists de colecionáveis e notas de estratégia, tudo definido no guia. O radar de perdíveis lista o que ainda dá pra perder e leva direto pro card.
    </td>
    <td width="33%" valign="top">
      <img src="docs/images/pt-BR/atlas.webp" alt="Aba Atlas com áreas, pontos de interesse e conexões" /><br />
      <b>Atlas.</b> Cada área com save points, NPCs, itens e pra onde ela leva. Já serve antes mesmo de ter a imagem do mapa.
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <img src="docs/images/pt-BR/map.webp" alt="Visualizador de mapa em tela cheia" /><br />
      <b>Visualizador de mapa.</b> Pinça, toque duplo, roda do mouse e arrastar. Cada mapa fica salvo pra uso offline na primeira vez que você abre.
    </td>
    <td width="33%" valign="top">
      <img src="docs/images/pt-BR/sync.webp" alt="Janela do Sync JSON" /><br />
      <b>Sync JSON.</b> Copia, baixa ou cola seu progresso pra levar de um aparelho pro outro. Colar funciona mesmo com o JSON no meio de uma mensagem maior.
    </td>
    <td width="33%" valign="top">
      <b>E mais</b>
      <ul>
        <li>Busca ignora acento e acha nomes nos dois idiomas.</li>
        <li>Filtros de só perdíveis e de esconder concluídos.</li>
        <li>Links diretos pra qualquer card ou área.</li>
        <li>App em português ou inglês. Cada guia segue o idioma em que você joga, então os nomes batem com o que aparece na tela.</li>
      </ul>
    </td>
  </tr>
</table>

## Começando

Você precisa do [Bun](https://bun.sh) 1.3 ou mais novo.

```bash
git clone <url-do-seu-fork> companion-hub
cd companion-hub
bun install
bun run dev
```

Abre http://localhost:5173 e escolhe **Ecos da Cripta**, o guia de demonstração. Pra testar no celular pelo Wi-Fi, roda `bun run dev --host` e abre o endereço Network que aparecer.

## Instalar no celular

O modo offline e o ícone na tela de início precisam de HTTPS, então use uma versão publicada.

- **iPhone:** abre o site no Safari, toca em Compartilhar e depois em **Adicionar à Tela de Início**.
- **Android:** abre no Chrome e toca em **Instalar app**.

Quando sai versão nova, o app mostra um botão **Atualizar** em vez de trocar tudo no meio da sua partida.

## Deploy na Vercel

1. Sobe o repositório pro GitHub.
2. Na Vercel, escolhe **Add New Project** e importa o repositório.
3. Mantém as configurações padrão e faz o deploy.

O `vercel.json` já configura o Bun, valida todos os guias antes do build e coloca os headers de cache certos. Cada push na `main` gera um deploy novo.

## Adicionar um jogo com agente de IA

O agente pesquisa, baixa os mapas, escreve o guia e confere se tudo compila.

**Claude Code.** Abre o projeto e pede com suas palavras:

```text
Adiciona um guia de Hollow Knight. Eu jogo em português.
```

A skill `add-game-guide` faz algumas perguntas rápidas antes: qual parte do jogo, em que idioma você joga, de onde tirar os mapas e como dividir as seções. Responde ou fala "usa os padrões".

**Cursor, Codex e outros agentes.** Eles leem o [`AGENTS.md`](AGENTS.md), que aponta pro mesmo fluxo. É só pedir do mesmo jeito.

**Quando um site bloqueia o download dos mapas,** o agente não tenta burlar a proteção. Ele cria uma checklist em `tasks/missing-maps-<jogo>.md`. Salva essas imagens em `public/maps/<jogo>/` com os nomes da lista e roda `bun run validate-guides`.

## Como funciona

```mermaid
flowchart LR
  A["src/data/games/*.json"] -->|schema Zod| B["validate-guides"]
  A -->|só o meta, no build| C["Lista de jogos"]
  A -->|um chunk por guia, sob demanda| D["Guia · Trackers · Atlas"]
  D <-->|por jogo e idioma| E[("localStorage")]
  E <-->|exportar e importar| F["Sync JSON"]
  G["public/maps/<jogo>/*.webp"] --> D
  H["Service worker"] -.->|guarda app, guias e mapas abertos| D
```

- Os guias são JSON puro, validados por um único schema Zod usado pelo app e pela linha de comando.
- A lista de jogos só carrega o `meta` de cada guia. O guia completo baixa quando você abre.
- O progresso é salvo por jogo e idioma em chaves versionadas, com migrações pra mudanças futuras de formato. Cards removidos somem sem erro quando o guia é atualizado.
- As rotas usam o hash da URL, então links diretos funcionam em qualquer hospedagem estática.

## Formato do guia

Um arquivo por jogo e idioma: `src/data/games/<jogo>.<idioma>.json`, por exemplo `hollow-knight.pt-BR.json`.

```jsonc
{
  "meta": { "slug": "hollow-knight", "title": "Hollow Knight", "language": "pt-BR", "version": "1.0.0",
            "sectionTerm": "Área", "spoilerPolicy": "zero", "navigationStyle": "relative-2d" },
  "sections": [{ "id": "s1-crossroads", "order": 1, "title": "Encruzilhada Esquecida", "cards": [
    { "id": "c-first-bench", "title": "Descansar no primeiro banco", "areaLabel": "Dirtmouth",
      "summary": "Vá pra direita, desça o poço e descanse.", "missable": false,
      "details": { "whereToGo": "...", "steps": ["..."], "tips": ["..."] } }
  ] }],
  "trackers": [{ "id": "t-mask-shards", "type": "counter", "title": "Fragmentos de Máscara", "target": 16 }],
  "atlas": [{ "id": "dirtmouth", "name": "Dirtmouth", "image": "dirtmouth.webp", "highlights": [] }]
}
```

- Schema completo: [`src/types/guide.schema.ts`](src/types/guide.schema.ts).
- Regras de escrita pra cards que continuam legíveis no meio do jogo: [`guide-style-rules.md`](.claude/skills/add-game-guide/references/guide-style-rules.md).
- Exemplo completo: [`example-demo.pt-BR.json`](src/data/games/example-demo.pt-BR.json).

> **Nunca renomeie um ID depois que o guia está em uso.** O progresso é salvo por ID.

## Estrutura do projeto

```text
src/
  components/      Interface React: abas, cards, janelas, visualizador de mapa
  data/games/      JSONs dos guias, carregados automaticamente
  hooks/           useGameProgress: progresso salvo com escrita agrupada
  i18n/            Textos da interface em inglês e português
  lib/             Lógica pura com testes: armazenamento, filtros, rotas, zoom
  types/           Schemas Zod dos guias e do progresso salvo
public/maps/       Imagens dos mapas por jogo
scripts/           validate-guides, fetch-maps, generate-icons
.claude/skills/    Fluxo add-game-guide e regras de escrita
```

## Scripts

| Comando | O que faz |
| --- | --- |
| `bun run dev` | Servidor de desenvolvimento |
| `bun run build` | Checagem de tipos e build de produção |
| `bun run preview` | Serve o build de produção localmente |
| `bun run test` | Testes unitários |
| `bun run lint` | Lint e checagem de formatação |
| `bun run format` | Corrige a formatação |
| `bun run validate-guides` | Valida todos os guias e os arquivos de mapa |
| `bun run fetch-maps` | Baixa mapas e converte pra WebP |
| `bun run icons` | Gera os ícones a partir de `public/icon.svg` |

## Para agentes de IA

Comece pelo [`AGENTS.md`](AGENTS.md). Lá estão os comandos, as convenções e as regras que protegem o progresso salvo. Pra adicionar ou atualizar um guia, siga o [`SKILL.md`](.claude/skills/add-game-guide/SKILL.md) passo a passo. Uma mudança só está pronta quando `bun run validate-guides`, `bun run test`, `bun run lint` e `bun run build` passam.
