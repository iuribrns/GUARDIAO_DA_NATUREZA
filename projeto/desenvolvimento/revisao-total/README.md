# Revisão de jogabilidade e interface

A campanha foi concluída nas cinco fases com teclado e controles de toque em
Chromium. A simulação de celular usa eventos de toque, joystick e botões reais
do jogo; não equivale a um teste em um aparelho físico com Safari ou Android.

## Problemas encontrados e corrigidos

- A primeira fase exigia altura mínima de 300 px. Com a barra do navegador
  aberta, os controles inferiores podiam sair da área visível.
- Em telas baixas, objetivos sobrepunham o joystick, inclusive com o tamanho
  dos controles ampliado. O resumo agora ocupa menos altura, mantém os
  contadores e permite abrir os detalhes com rolagem interna.
- A moldura acompanhava a rolagem dos objetivos. O conteúdo agora rola dentro
  dela, mantendo as bordas fixas e o gesto de toque disponível.
- “Reciclagem” quebrava no meio da palavra no celular. O resumo usa “Reciclar”
  e mantém o nome completo nos detalhes.
- A transparência do painel dependia apenas da altura de Kai na tela. Agora
  considera a interseção real entre o personagem e o painel, reutilizando as
  medidas já armazenadas para posicionar os nomes dos personagens.

## Verificações

- Caminhos, cercas, ponte, reservatório, quinas e acesso a todos os objetivos.
- Resgates nas fases de incêndio, rio e fauna, incluindo salvamento e recarga.
- Plantar, regar, selecionar sementes, reciclar e concluir as cinco fases.
- Direções, trajes, caminhada, nado, equipamentos e acompanhamento da Flora.
- Menu, apresentações, mochila, configurações, pausa, recompensas e reinício.
- Tela cheia mantida em Jogar e nas cinco fases, saída manual e rotação.
- Passagem para a próxima fase sem banner de vitória residual.
- Cinco restaurações, retrospectiva, cutscene enviada e créditos.
- Carregamento lento, falha de imagens e recuperação de navegação.

O teste `controles.cjs` cobre as cinco fases em 568×320, 640×280 e 844×390,
texto maior, controles ampliados, joystick nos dois lados, alteração da altura
pelo navegador e rolagem por gesto de toque nos detalhes dos objetivos.
Ele integra `npm test` e `npm run test:build`.

Os testes de transição existentes também passaram a usar os tempos configurados
e amostras colhidas dentro do navegador, evitando falhas causadas pelo tempo das
chamadas entre o navegador e o executor de testes.
