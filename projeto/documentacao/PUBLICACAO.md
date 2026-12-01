# Publicação no GitHub Pages

Repositório: `iuribrns/GUARDIAO_DA_NATUREZA`.

**[Abrir o jogo](https://iuribrns.github.io/GUARDIAO_DA_NATUREZA/)**

O workflow `.github/workflows/pages.yml` publica as atualizações da `main`. Em **Settings → Pages → Build and deployment → Source**, a origem deve ser **GitHub Actions**.

A publicação prepara Node.js 24, executa `npm run build` e `npm run check:site`, envia `dist/` e publica no ambiente `github-pages`. A compilação usa módulos nativos do Node.js e não precisa instalar as dependências de testes nessa etapa.

O checkout do Actions exclui as artes históricas, o arquivo de experiências, a documentação e os pacotes de entrega. Esses materiais não são necessários para montar o jogo. O catálogo de recursos está em `projeto/desenvolvimento/organizacao/recursos.json`.

## Conferência local

Execute na raiz do repositório:

```sh
npm ci
npm run build
npm run check:site
npm run audit:files
npm run test:build
```

Os testes de navegador incluem o carregamento do jogo em uma subpasta equivalente à usada pelo GitHub Pages. Os caminhos são relativos para que código, imagens, sprites, fontes, áudio e vídeo continuem funcionando nessa subpasta.

As URLs antigas das páginas de `tela-inicial/` recebem redirecionamentos gerados na compilação. As fontes correspondentes ficam em `jogo/tela-inicial/`.

O site não inclui `projeto/`, `assets/historico/`, `node_modules/` ou resultados de testes. A URL pública só está atualizada depois de o workflow de publicação terminar com sucesso.
