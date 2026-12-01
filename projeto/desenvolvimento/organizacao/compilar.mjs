await import("./publicacao.mjs");
await import("../viva/compilar.mjs");
const { build } = await import("../brisa-suave/agrupar.mjs");
build();
await import("./compatibilidade.mjs");
