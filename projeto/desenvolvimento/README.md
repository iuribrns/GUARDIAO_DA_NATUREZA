# Desenvolvimento

As ferramentas do projeto ficam aqui. O código jogável está em [`jogo/`](../../jogo/) e os recursos estão em [`assets/`](../../assets/README.md).

| Local                        | Responsabilidade                                                              |
| ---------------------------- | ----------------------------------------------------------------------------- |
| `organizacao/`               | Compilação, catálogo de recursos, compatibilidade e auditoria da organização. |
| `viva/`                      | Manifesto gerado, cópia do site e executor da suíte.                          |
| `validacao/`                 | Testes que antes estavam junto das páginas e da física do jogo.               |
| Demais pastas de testes      | Verificações de fases, mapas, sprites, telas e controles.                     |
| `scripts/` e `editores.json` | Ferramentas opcionais de edição.                                              |
| `ambiente/`                  | Instruções do ambiente de desenvolvimento.                                    |
| `vite.config.mjs`            | Servidor local e prévia do site compilado.                                    |

Execute os comandos na raiz do repositório, usando Node.js 24:

```sh
npm ci
npm run dev
npm run build
npm run check:site
npm run audit:files
npm run test:build
```

`npm test` usa o servidor de desenvolvimento. `npm run test:build` usa os arquivos preparados em `dist/`. Os testes de navegador usam Chromium/Chrome, configurável por `CHROMIUM_PATH`.

O catálogo `organizacao/recursos.json` define as entradas e os recursos publicados. Depois de adicionar imagens, sons ou atlas, atualize o catálogo e compile novamente. O histórico em `assets/historico/` e `projeto/arquivo/` fica fora do site.

`organizacao/estrutura.json` registra a reorganização atual. `organizacao/plano.json` preserva o registro da organização anterior. A auditoria confere os materiais históricos, a integridade da mídia e a ausência de recursos fora da pasta `assets/`.

Os editores opcionais usam `npm run tools:install` e `npm run check:tools`. O laboratório antigo com Phaser e GSAP está em `projeto/arquivo/desenvolvimento/laboratorio/` e não é necessário para instalar ou jogar a versão atual.

Para obter uma cópia de trabalho sem as artes e experiências históricas:

```sh
git clone --depth 1 --filter=blob:none --sparse https://github.com/iuribrns/GUARDIAO_DA_NATUREZA.git
cd GUARDIAO_DA_NATUREZA
git sparse-checkout set .github assets/jogo assets/tela-inicial assets/identidade-flora assets/otimizados jogo projeto/desenvolvimento projeto/documentacao
```

Essa cópia compila e testa a versão atual. A auditoria completa dos arquivos históricos exige também `assets/historico/` e `projeto/arquivo/`.
