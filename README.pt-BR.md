<img src="web/mark.svg" width="58" alt="Radar da Loja">

# Radar da Loja Community Edition

**Painel de vendas e gestão de desempenho para o varejo** · [English](README.md)

[![Node.js 24](https://img.shields.io/badge/Node.js-24-317344)](https://nodejs.org/en/download)
[![SQLite](https://img.shields.io/badge/database-SQLite-16466d)](https://sqlite.org/)
[![Docker Compose](https://img.shields.io/badge/Docker-Compose-1264b5)](https://docs.docker.com/compose/)

Quanto falta para bater a meta? Qual dia trouxe mais vendas? O Radar reúne os lançamentos do caixa, o ranking e as campanhas numa visão que uma pequena loja pode hospedar por conta própria.

## Origem no varejo

Há vários meses, os colaboradores das nossas lojas usam o [Radar Indiana](https://radarindiana.com/) diariamente para acompanhar vendas e metas. Essa experiência orientou a criação da Community Edition. O link abre a tela de acesso do sistema privado. Para experimentar a edição comunitária com dados fictícios, siga os primeiros passos abaixo.

Esta edição independente está em pré-lançamento. Ainda não há adoção pública comprovada. O código está disponível sob a [AGPL-3.0-only](LICENSE).

![Painel com dados fictícios](docs/dashboard.png)

## Primeiros passos

```sh
docker compose up -d --build
```

Acesse [localhost:3000](http://localhost:3000) e clique em **Explorar demonstração**. Escolha o mês anterior e toque ou use Tab nas barras do gráfico. A demonstração é somente leitura e usa uma base temporária separada.

Para cadastrar o administrador, saia da demonstração e consulte o código privado com `docker compose exec radar cat /data/setup.txt`. Sem Docker, use Node 24.14 ou superior da série 24, execute `npm start` e abra `data/setup.txt`. Guarde a senha com cuidado.

1. Em **Administração**, adicione uma equipe, um vendedor e um setor. Defina a meta mensal, o nome e a cor da loja.
2. Lance uma venda em **＋ Venda** ou importe um [CSV](web/modelo.csv) com nomes cadastrados em **Vendas**. Cada linha é um ticket. Repetir o arquivo duplica vendas.
3. Confira totais diários e mensais, ticket médio, ranking e distância da meta. Crie campanhas por período para a loja ou um setor.
4. Crie leitores para consulta. Somente o administrador altera dados.

<details><summary>Ver captura no celular</summary>

<img src="docs/mobile.png" width="320" alt="Radar mobile">

</details>

## Experiência do mantenedor

Mantenho três aplicações web em produção. Essa experiência orienta os cuidados que adoto neste projeto com a integridade dos dados, o controle de acesso e as atualizações.

- [Radar Indiana](https://radarindiana.com/) acompanha as vendas e metas das equipes das lojas.
- [Zelora Agenda](https://zeloraagenda.com/) ajuda prestadores de serviços a gerenciar agendamentos e a rotina do negócio.
- [Frizzy Barbearia](https://frizzybarbearia.com/) organiza as reservas e a agenda diária da barbearia.

O código e os dados desses sistemas comerciais permanecem privados. A adoção da Community Edition é acompanhada separadamente.

## Arquitetura

```mermaid
flowchart LR
  A[HTML / CSS / JavaScript] -->|JSON| B[Node.js 24]
  B --> C[(SQLite)]
  B --> D[Demonstração em memória]
```

Uma loja por instalação, sem pacotes npm em produção. [Instalação](docs/INSTALLATION.md) · [Arquitetura](docs/ARCHITECTURE.md) · [Configuração](docs/CONFIGURATION.md) · [Operação e backup](docs/DEPLOYMENT.md)

## Contribuição e licença

Para testar mudanças, execute `npm ci --ignore-scripts`, `npm run lint`, `npm test`, `npm run build` e `npm run test:ui` (Chrome). Use somente exemplos fictícios. Uso, modificação e redistribuição seguem a [GNU AGPL versão 3](LICENSE). Ao oferecer uma versão modificada em rede, disponibilize o código correspondente aos usuários remotos conforme a seção 13.

[Contribuir](CONTRIBUTING.md) · [Roadmap](ROADMAP.md) · [Segurança](SECURITY.md) · [Changelog](CHANGELOG.md)
