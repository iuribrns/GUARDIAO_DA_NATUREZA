# Controladores atuais

O jogo usa estas fontes na composição das entradas de `jogo/viva/`, `jogo/floresta-viva/` e `jogo/jornada/`.

- `floresta.js`: exploração e objetivos da primeira fase.
- `campanha.js`: exploração e objetivos das fases 2 a 5.
- `kai.js`: animações, trajes e equipamentos de Kai.
- `rotas.js`: cálculo de caminhos sem bloquear a interface.
- `renderizacao.js`, `natureza.js` e `disposicao.js`: composição e organização dos cenários.
- `menu.js` e `folhas.js`: composição do mapa, navegação e efeitos do menu.

As artes desses módulos estão em [`assets/jogo/trilhas-vivas/`](../../assets/jogo/trilhas-vivas/) e nas demais pastas de recursos compartilhados. As transições e o carregamento ativos ficam em `jogo/brisa-suave/` e `jogo/remodelacao/`.

Os controladores antigos de mapa, transição e carregamento foram preservados em [`projeto/arquivo/jogo/trilhas-vivas/`](../../projeto/arquivo/jogo/trilhas-vivas/). Eles não são publicados nem usados pela versão atual.

Testes e medições ficam em [`projeto/desenvolvimento/trilhas-vivas/`](../../projeto/desenvolvimento/trilhas-vivas/).
