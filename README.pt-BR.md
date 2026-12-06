<div align="center">

<img src="public/icon.svg" width="88" alt="Ícone do Companion Hub" />

# Companion Hub

**Peça pro seu agente de IA um guia de qualquer jogo. Receba um app de bolso pro celular.**

[English](README.md) · Português

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmazulo%2Fcompanion-hub&project-name=companion-hub&repository-name=companion-hub)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/mazulo/companion-hub)
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/mazulo/companion-hub)

<img src="docs/images/pt-BR/hero.webp" alt="Um guia gerado aberto no celular: abas Guia, Trackers e Atlas" width="900" />

</div>

---

## O que é

O Companion Hub é uma **skill pra agentes de IA**, junto com tudo que essa skill precisa pra entregar um guia pronto.

Você diz o jogo. A skill `add-game-guide` pesquisa a progressão, as quests perdíveis e os mapas, escreve um guia seguindo regras pensadas pra quem está jogando, confere tudo, e este repositório transforma o resultado num app offline que fica no seu celular enquanto você joga.

- **Qualquer jogo.** Metroidvania, RPG, soulslike, aquela DLC que ficou pela metade. Você escolhe quanto do jogo cobrir.
- **A pesquisa é feita por você.** Ordem recomendada, pontos sem volta, escolhas de diálogo, requisitos de itens, mapa de cada área, com todas as fontes listadas no guia.
- **Escrito pra jogar, não pra ler.** Sem spoilers, direções que batem com a câmera do jogo, perdíveis avisados antes de você perder, nomes exatamente como o jogo mostra no seu idioma.
- **É seu.** Arquivos estáticos em hospedagem grátis, funciona offline, progresso salvo no seu aparelho.

## Demo

Do `git clone` e pedido pro agente até usar o app gerado no celular:

<p align="center">
  <a href="docs/demo.mp4">
    <img src="docs/demo.gif" alt="Demonstração do Companion Hub: git clone, pedido na skill do agente, retomar de checkpoint, guia, trackers, zoom nítido no mapa e Sync JSON" width="900" />
  </a>
</p>

<p align="center">
  <sub>Clique pra abrir o vídeo completo em 720p 30fps: <a href="docs/demo.mp4"><code>docs/demo.mp4</code></a></sub>
</p>

## Como funciona

```mermaid
flowchart LR
  U["Você: 'Adiciona um guia de Hollow Knight'"] --> S["Agente roda a skill add-game-guide"]
  S --> R["Pesquisa progressão, perdíveis e nomes"]
  S --> M["fetch-maps baixa e otimiza os mapas"]
  R --> J["Escreve o JSON do guia"]
  M --> J
  J --> V["validate-guides, testes e build"]
  V --> P["App offline no seu celular"]
```

1. **Perguntas iniciais.** A skill faz algumas perguntas rápidas: qual parte do jogo, em que idioma você joga, de onde tirar os mapas e como dividir as seções. Ou você fala "usa os padrões".
2. **Pesquisa.** Lê wikis, fontes oficiais e guias, e marca o que não conseguiu confirmar em vez de inventar.
3. **Mapas.** O `fetch-maps` baixa o mapa de cada área e converte pra WebP. Se um site bloquear, a skill não tenta burlar a proteção. Ela te entrega uma checklist do que falta colocar na mão.
4. **Guia.** Escreve `src/data/games/<jogo>.<idioma>.json` seguindo as [regras de escrita](.claude/skills/add-game-guide/references/guide-style-rules.md).
5. **Checagem.** A tarefa só termina quando o guia valida, os testes passam e o app compila.
6. **Jogar.** Abre o app, escolhe o jogo e começa a marcar.

## Começando

Você precisa do [Bun](https://bun.sh) 1.3 ou mais novo e de um agente de IA pra código.

```bash
git clone https://github.com/mazulo/companion-hub.git companion-hub
cd companion-hub
bun install
```

Abre a pasta no seu agente e pede um guia:

```text
Adiciona um guia de Hollow Knight. Eu jogo em português.
```

Depois é só ver:

```bash
bun run dev
```

Abre http://localhost:5173. Já tem um guia de demonstração, **Ecos da Cripta**, se quiser dar uma olhada antes.

### Agentes suportados

| Agente | Como ele encontra o fluxo |
| --- | --- |
| Claude Code | Carrega `add-game-guide` como skill automaticamente |
| Cursor, Codex e outros | Leem o [`AGENTS.md`](AGENTS.md), que aponta pro mesmo fluxo |

Hoje o Claude Code é o testado de ponta a ponta. O suporte aos outros está planejado pro lançamento open source.

## O app que o seu guia vira

<table>
  <tr>
    <td width="33%" valign="top">
      <img src="docs/images/pt-BR/guide.webp" alt="Aba Guia com um card aberto" /><br />
      <b>Guia.</b> Fechado, cada card ocupa uma linha. Aberto, mostra onde ir, o passo a passo em ordem e as pegadinhas. Perdíveis aparecem em vermelho, antes do ponto sem volta.
    </td>
    <td width="33%" valign="top">
      <img src="docs/images/pt-BR/trackers.webp" alt="Aba Trackers com radar de perdíveis e contadores" /><br />
      <b>Trackers.</b> Contadores, checklists de colecionáveis e notas de estratégia que a skill criou pra esse jogo. O radar de perdíveis lista o que ainda dá pra perder.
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
      <b>Sync JSON.</b> Copia, baixa ou cola seu progresso pra levar de um aparelho pro outro.
    </td>
    <td width="33%" valign="top">
      <b>E mais</b>
      <ul>
        <li>Busca ignora acento e acha nomes nos dois idiomas.</li>
        <li>Filtros de só perdíveis e de esconder concluídos.</li>
        <li>Links diretos pra qualquer card ou área.</li>
        <li>Interface do app em português ou inglês.</li>
      </ul>
    </td>
  </tr>
</table>

## Coloca no celular

O modo offline e o ícone na tela de início precisam de HTTPS, então faz o deploy primeiro. É de graça.

1. Clica num dos botões de deploy lá no topo. Cada um copia o repositório pra sua conta do GitHub e faz o deploy. A Vercel é o alvo principal; Netlify e Cloudflare funcionam pelo `netlify.toml` e pelo `wrangler.jsonc`.
2. Todo build valida os guias antes, e os headers de cache certos já estão configurados nos três.
3. **iPhone:** abre o site no Safari, toca em Compartilhar e depois em **Adicionar à Tela de Início**. **Android:** abre no Chrome e toca em **Instalar app**.

Cada guia novo que você gera e sobe aparece no celular depois do próximo deploy. O app mostra um botão **Atualizar** em vez de trocar tudo no meio da sua partida.

Para o passo a passo de botões de 1 clique, deploy por CLI de uma branch local e domínio personalizado na Vercel, Netlify e Cloudflare Workers, veja o [guia de deploy](docs/DEPLOY.pt-BR.md).

## Por dentro

- **Guias são dados.** Um arquivo JSON por jogo e idioma, validado por um único schema Zod usado pelo app e pela linha de comando. Schema: [`src/types/guide.schema.ts`](src/types/guide.schema.ts). Exemplo completo: [`example-demo.pt-BR.json`](src/data/games/example-demo.pt-BR.json).
- **Só carrega o que você abre.** A lista de jogos traz só o `meta` de cada guia. O guia completo baixa quando você escolhe o jogo.
- **Progresso seguro entre atualizações do guia.** Salvo por jogo e idioma em chaves versionadas, com migrações. Os IDs são permanentes, então gerar de novo ou ampliar um guia mantém o que você já marcou.
- **Roda em qualquer hospedagem estática.** As rotas usam o hash da URL, então links diretos não precisam de configuração no servidor.
- **Offline por padrão.** Um service worker guarda o app e todos os guias, e cada mapa depois da primeira vez que você abre.

## Estrutura do projeto

```text
.claude/skills/add-game-guide/   A skill: fluxo e regras de escrita
scripts/                         validate-guides, fetch-maps, map-pages, gates de qualidade, ícones
vite/                            Plugins de build: índice de metadados dos guias e PWA
src/data/games/                  Guias gerados, carregados automaticamente
public/maps/                     Imagens dos mapas por jogo
src/
  app/                           Shell do app, rotas, error boundary, header, barra de abas
  features/                      UI por feature: catalog, guide, trackers, atlas, sync
  core/                          Lógica pura com testes: store de progresso, filtros, resume, zoom
  hooks/                         ProgressStoreContext ligando o store ao React
  ui/                            Primitivos compartilhados (Button, Card, Badge, Sheet, ícones SVG)
  i18n/                          Textos da interface em inglês e português, agrupados por feature
  types/                         Schemas Zod dos guias e do progresso salvo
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

Comece pelo [`AGENTS.md`](AGENTS.md): comandos, convenções e as regras que protegem o progresso salvo. Pra gerar ou atualizar um guia, siga o [`SKILL.md`](.claude/skills/add-game-guide/SKILL.md) passo a passo. Pronto significa `bun run validate-guides`, `bun run test`, `bun run lint` e `bun run build` passando.
