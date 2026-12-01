# Conclusão de Resgate da Fauna

Aplica o kit da fase 3 sem substituir os resumos das outras quatro fases.

- Artes utilizadas: `assets/jogo/conclusao-fauna/`; referências não publicadas: `assets/historico/conclusao-fauna/`.
- Os arquivos WebP foram preservados. Os recortes proporcionais dos personagens estão no atlas de `conquista-viva`.
- O colar e os cinco espaços de cristais usam os componentes dinâmicos do jogo. Os números dos cartões vêm dos objetivos da fase.
- O carregamento das artes começa ao apresentar a recompensa, sem bloquear a entrada da fase.
- Em telas baixas, somente o conteúdo central rola; o título e o botão de avanço permanecem visíveis.
- A mensagem de salvamento respeita o resultado real da gravação no navegador.

Guia recebido: `projeto/documentacao/guias/Guia-conclusao-resgate-da-fauna.docx`.

Validação com Chromium e tamanhos de PC/celular:

```sh
npm run build
npm run test:build -- --from=conclusao-fauna/verificar --to=conclusao-fauna/verificar
```

O teste cobre a entrega da missão, três e cinco cristais, revisitas, texto ampliado, menos movimento, falha ao salvar e passagem para a fase 4 sem manter o painel anterior.
