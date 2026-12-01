# Recursos do jogo

Esta é a pasta central de imagens, sprites, texturas, atlas, fontes, sons e vídeos.

| Pasta               | Conteúdo                                                                                        |
| ------------------- | ----------------------------------------------------------------------------------------------- |
| `jogo/`             | Recursos agrupados pelo módulo que os utiliza: fases, personagens, mapas, controles e cutscene. |
| `tela-inicial/`     | Fonte e texturas usadas pela interface.                                                         |
| `identidade-flora/` | Ícone do jogo.                                                                                  |
| `otimizados/`       | Recursos compartilhados otimizados.                                                             |
| `historico/`        | Artes originais, arquivos de criação e referências antigas; não são publicados no site.         |

Os arquivos JavaScript que controlam o jogo ficam em [`jogo/`](../jogo/). Os atlas em JSON permanecem junto das imagens que descrevem. Os caminhos dos atlas usados pelo código são relativos ao módulo consumidor.

O [catálogo de publicação](../projeto/desenvolvimento/organizacao/recursos.json) define quais recursos entram no site. Adicione novos recursos a esse catálogo antes de compilar.

As cópias de mídia com SHA-256 idêntico foram consolidadas. O [registro da organização](../projeto/desenvolvimento/organizacao/estrutura.json) permite localizar cada arquivo pelo caminho anterior.
