# AI Developer Assistant

Assistente para equipes de desenvolvimento que reúne documentação técnica por projeto e, em uma etapa posterior, usa esse contexto para responder perguntas sobre o sistema. A primeira entrega permite cadastrar projetos, enviar documentos de exemplo e acompanhar seu processamento.

O projeto é um laboratório de engenharia de backend, System Design, AI Engineering e desenvolvimento assistido por IA. O primeiro desafio é medir o que muda quando a API deixa de esperar pelo processamento de um documento e passa a devolver um identificador para acompanhamento.

## Roadmap incremental

| Etapa | Entrega | Resultado esperado |
| --- | --- | --- |
| 0 · Documentação | Visão, requisitos e arquitetura | Validar o recorte do MVP e definir os primeiros contratos. |
| 1 · MVP inicial | API NestJS em monólito modular, cadastro e consulta de projetos e envio de documentos com processamento simulado | Comparar Request–Response síncrono com processamento assíncrono acompanhado por polling. |
| 2 · Processamento confiável | Fila durável, consumidor e tratamento de falhas | Testar reinício, retentativas e entrega duplicada. Comparar polling, long polling e distribuição de eventos. |
| 3 · MVP com IA | Extração, divisão do texto em trechos, embeddings e chat com fontes do projeto | Validar o fluxo de RAG e experimentar streaming via SSE. |
| 4 · Evolução | Histórico, investigação de erros e logs, notificações e observabilidade | Avaliar WebSocket, medir latência e custo por resposta e preparar CI/CD e deploy. |

Os incrementos 1 a 4 são planejados. As escolhas em aberto estão marcadas como **Proposta** na arquitetura.

## Stack

O ponto de partida é **TypeScript e NestJS**, com HTTP e módulos no mesmo processo. A conversa anterior propôs PostgreSQL e TypeORM para persistência, RabbitMQ para mensageria, pgvector e OpenAI API para RAG, Jest para testes, Docker para infraestrutura local, OpenTelemetry para observabilidade e GitHub Actions para CI/CD. Redis é uma opção para cache e controle de requisições quando houver demanda demonstrada.

## Documentação

- [Requisitos](docs/requirements.md) — escopo, regras de negócio e critérios de aceitação.
- [Arquitetura](docs/architecture.md) — módulos, fluxos, experimentos e decisões propostas.

O projeto está na etapa de documentação. O trabalho de implementação começa pela revisão dos requisitos, pela modelagem das primeiras entidades e pela criação das GitHub Issues. Use documentação pública adequada ao teste ou material fictício nos experimentos.
