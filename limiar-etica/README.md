# Limiar Ético

**Atividade individual.**

**Entrada única:** [`um-dia/`](um-dia/) ([Ética Interativa](https://etica.drmarionascimento.com.br/limiar-etica/um-dia/)). Nove histórias: empresa e faculdade, escola, projeto do bairro, academia, laboratório (iniciação científica), clube (categorias de base), reabilitação cardiovascular, evento da escola (passeio e festival esportivo) e estágio. Links diretos: `?dia=empresa`, `?dia=escola`, `?dia=bairro`, `?dia=academia`, `?dia=pesquisa`, `?dia=clube`, `?dia=reabilitacao`, `?dia=evento`, `?dia=estagio`. O endereço antigo `limiar-etica/` redireciona para o jogo.

## Documentos (só do projeto)

- [`docs/GDD-percurso-limiar-etico-v0.2.md`](docs/GDD-percurso-limiar-etico-v0.2.md): visão geral, decisões e histórico por versão.
- [`docs/PROGRAMA-limiar-etico-v0.1.md`](docs/PROGRAMA-limiar-etico-v0.1.md): conteúdo programático (teoria → competências → cenas) e fontes.
- [`docs/ROTEIRO-de-uso-limiar-etico-v0.1.md`](docs/ROTEIRO-de-uso-limiar-etico-v0.1.md): uso em aula e palestra.
- [`docs/PSS10-situacoes-e-contextos-v0.1.md`](docs/PSS10-situacoes-e-contextos-v0.1.md) e [`docs/PSS10-balizamento-interno-v0.1.md`](docs/PSS10-balizamento-interno-v0.1.md): régua interna de estresse (nunca mostrada ao aluno).

## Código e testes

A atividade usa HTML, JavaScript e CSS e pode ser servida como um site estático. Na raiz do repositório, execute os testes da edição individual com Node.js.

```sh
node --test limiar-etica/um-dia/testes/*.test.mjs
```

A suíte cobre o motor, as escolhas das nove histórias, os indicadores, o Balanço e o conteúdo didático.

- `docs/SALA-ao-vivo-v0.1.md`: documentação histórica da sala ao vivo. Os endereços antigos do simulador abrem a atividade individual.

A edição do Ética Interativa reúne a atividade solo, as fontes, os ícones e a biblioteca de exportação neste diretório. Os arquivos históricos de sala são preservados como referência. A entrada pública e o jogo usam somente os recursos locais.
