# Estrutura do projeto

A raiz separa recursos (`assets/`), parte jogável (`jogo/`) e materiais de apoio (`projeto/`).

## Recursos

- `assets/jogo/<modulo>/`: imagens, sprites, sons, vídeos e atlas do módulo correspondente.
- `assets/tela-inicial/`: fonte e texturas da interface.
- `assets/identidade-flora/` e `assets/otimizados/`: identidade e recursos compartilhados.
- `assets/historico/`: originais de criação e referências anteriores, excluídos do site.

Nenhum recurso visual foi redesenhado ou recomprimido nesta organização. As cópias com SHA-256 idêntico foram consolidadas, mantendo um arquivo por conteúdo. O [registro da mudança](../desenvolvimento/organizacao/estrutura.json) contém origem, destino, tamanho e SHA-256.

## Código do jogo

| Caminho                   | Função                                                           |
| ------------------------- | ---------------------------------------------------------------- |
| `index.html`              | Janela permanente que mantém a tela cheia durante a navegação.   |
| `jogo/viva/`              | Menu, mapa das fases, configurações e Sobre o jogo.              |
| `jogo/floresta-viva/`     | Primeira fase.                                                   |
| `jogo/jornada/`           | Fases 2 a 5.                                                     |
| `jogo/trilhas-vivas/`     | Controladores, mapa, navegação e renderização atuais.            |
| `jogo/tela-inicial/`      | Módulos compartilhados e entradas antigas do menu.               |
| Demais módulos de `jogo/` | Física, áudio, interface, personagens e recursos compartilhados. |

Os caminhos de carregamento e dos atlas apontam para a pasta central de recursos. Os testes que estavam em `jogo/*/validacao/` foram reunidos em `projeto/desenvolvimento/validacao/`.

## Materiais de apoio

| Pasta                      | Conteúdo                                                              |
| -------------------------- | --------------------------------------------------------------------- |
| `projeto/desenvolvimento/` | Compilação, auditoria, testes atuais e ferramentas opcionais.         |
| `projeto/documentacao/`    | Esta estrutura e as instruções de publicação.                         |
| `projeto/arquivo/`         | Fontes, roteiros e experiências históricas preservados para consulta. |
| `projeto/entregas/`        | Pacotes históricos para download.                                     |

Os materiais históricos mantêm seus conteúdos; seus caminhos antigos podem ser consultados pelo registro da mudança. Eles não são dependências do jogo publicado.

## Publicação

`npm run build` lê `projeto/desenvolvimento/organizacao/recursos.json`, resolve os scripts e estilos usados pelas entradas, copia os recursos selecionados para `dist/` e agrupa os arquivos de código das três entradas principais.

A compilação também gera redirecionamentos para as páginas antigas de `tela-inicial/`, preservando links e marcadores anteriores. Esses redirecionamentos só existem no site gerado; o código do menu fica em `jogo/`.

`projeto/`, `assets/historico/`, dependências e resultados dos testes não são publicados. `npm run check:site` verifica os recursos e os caminhos relativos; `npm run audit:files` confere a preservação dos arquivos e a separação das pastas.

Mover arquivos e remover cópias repetidas reduz o conteúdo da revisão atual. Isso não apaga versões do histórico do Git. O navegador carrega somente os arquivos usados no fluxo do jogador.
