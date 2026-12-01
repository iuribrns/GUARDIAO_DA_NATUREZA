# Guardião da Natureza

Kai e Flora exploram cinco regiões, cuidam dos animais e restauram a Árvore Guardiã. O jogo funciona deitado, no computador e no celular.

**[Jogar agora](https://iuribrns.github.io/GUARDIAO_DA_NATUREZA/)** · [Código do jogo](jogo/) · [Guia do projeto](projeto/README.md)

## Organização

```text
assets/                     Imagens, sprites, texturas, sons, fontes e vídeos
  jogo/                     Recursos dos módulos e das cinco fases
  tela-inicial/             Fontes e texturas da interface
  historico/                Originais e materiais antigos preservados
jogo/                       HTML, CSS e JavaScript da parte jogável
  viva/                     Início, mapa, configurações e Sobre o jogo
  floresta-viva/            Primeira fase
  jornada/                  Fases 2 a 5
  tela-inicial/             Módulos compartilhados e entradas de compatibilidade
projeto/                    Materiais que não são o jogo publicado
  desenvolvimento/         Compilação, testes e ferramentas
  documentacao/             Estrutura e publicação
  arquivo/                  Código, documentos e experiências antigas
  entregas/                 Pacotes para download
.github/workflows/          Publicação automática no GitHub Pages
```

As artes ficam em [`assets/`](assets/README.md); a parte jogável fica em [`jogo/`](jogo/README.md). O [guia da estrutura](projeto/documentacao/ESTRUTURA.md) explica os módulos, os recursos históricos e a auditoria dos arquivos movidos.

## Executar

Requer Node.js 24 e npm.

```sh
npm ci
npm run dev
```

Abra o endereço mostrado no terminal. Para preparar e conferir a versão publicada:

```sh
npm run build
npm run check:site
npm run audit:files
npm run test:build
```

`dist/` é gerada automaticamente com os arquivos do site. `node_modules/`, os resultados dos testes e os materiais históricos ficam fora da publicação.

**Controles:** WASD/setas para mover, Enter para cuidar ou conversar, B para abrir a mochila e Esc para pausar. No celular, use o joystick e os botões de toque.

Projeto acadêmico da **UNEB**, disciplina Web 1, com apoio do Professor Peterson Lobato. Criação e gestão: Iuri Barroso Nascimento. Programação: Hicham Mohamed El Attar e Eric Nascimento. Design: Natson Evangelista.
