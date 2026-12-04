# Arquitetura do AI Developer Assistant

## Arquitetura inicial

O backend começa como um **monólito modular NestJS** em TypeScript. Um processo serve a API HTTP e executa os dois caminhos do experimento. Os módulos expõem seus casos de uso e mantêm suas regras e acesso aos dados sob sua própria responsabilidade.

| Módulo | Responsabilidade |
| --- | --- |
| Projetos | Cadastrar e consultar projetos. Fornecer aos outros módulos a verificação de existência do projeto. |
| Documentos | Validar o envio, associar o arquivo ao projeto, manter o estado e expor a consulta de acompanhamento. |
| Processamento | Executar a mesma simulação nos dois caminhos, registrar duração e devolver o resultado ao módulo de documentos. |

**Proposta.** Começar com persistência local em PostgreSQL via TypeORM para projetos e estados dos documentos. Usar uma fila em memória para o primeiro experimento assíncrono. Se o processo reiniciar, a fila perde os trabalhos em memória. O ensaio usa dados descartáveis e trata estados interrompidos como falhas ao reiniciar. A etapa durável passa a recuperar trabalhos aceitos.

```mermaid
flowchart LR
    Cliente -->|HTTP| Docs[Documentos]
    Cliente -->|HTTP| Projetos
    subgraph NestJS[Monólito modular NestJS]
        Docs -->|Verifica projeto| Projetos
        Docs -->|Chama e aguarda| Proc[Processamento simulado]
        Docs -->|Agenda trabalho| Fila[Fila em memória]
        Fila --> Proc
        Proc -->|Retorna resultado| Docs
    end
    Projetos --> Banco[(PostgreSQL proposto)]
    Docs --> Banco
```

### Fluxo do primeiro experimento

**Contratos propostos.** `POST /projects` cria o projeto e `GET /projects/{projectId}` o consulta. `POST /projects/{projectId}/documents` recebe o arquivo. `GET /projects/{projectId}/documents/{documentId}` consulta o estado.

1. Nos dois caminhos, a API valida o arquivo e o projeto antes de iniciar o trabalho.
2. No caminho síncrono, a API espera a simulação terminar. Em caso de sucesso, devolve `201 Created` com o documento processado.
3. No caminho assíncrono, a API registra o documento como `PENDENTE`, agenda o trabalho e devolve `202 Accepted` com a URL de acompanhamento. Se o agendamento falhar, registra a falha e responde com erro.
4. O executor assíncrono marca o início e o desfecho. O cliente usa a URL até observar um estado terminal.

## Experimentos de Communication Design Patterns

| Padrão | Aplicação | O que observar |
| --- | --- | --- |
| Request–Response | Cadastro e consulta de projetos via HTTP. | Códigos de resposta, validação e latência. |
| Comunicação síncrona | Consulta de documentos e processamento simulado dentro da requisição. | Tempo de espera, comportamento sob concorrência e efeito de timeouts. |
| Comunicação assíncrona | Processamento em segundo plano com o mesmo atraso simulado. | Tempo até o aceite, tempo até a conclusão e acúmulo de trabalho. |
| Polling | Consultar periodicamente a URL de estado. | Requisições por documento e atraso entre conclusão e descoberta pelo cliente. |
| Long polling | Aguardar uma mudança de estado ou o fim do timeout antes de consultar novamente. | Tempo de descoberta, conexões abertas e comportamento após o timeout. |
| Publish/Subscribe | Distribuir a conclusão de um documento para assinantes de notificação e métricas. | Independência dos assinantes e efeito de duplicatas ou indisponibilidade. |
| Server-Sent Events (SSE) | Enviar trechos da resposta da IA pelo servidor. | Tempo até o primeiro trecho, desconexão e encerramento do stream. |
| WebSocket | Testar notificações e uma confirmação enviada pelo cliente. | Reconexão, controle de acesso e custo operacional da comunicação bidirecional. |

**Protocolo proposto.** Comparar primeiro os caminhos síncrono e assíncrono com o mesmo atraso e carga. Registrar separadamente latência da resposta HTTP e tempo até o estado terminal. Repetir com falha simulada e requisições concorrentes. Depois, comparar polling e long polling sob a mesma carga e registrar a quantidade de requisições, as conexões abertas e o atraso de descoberta. Manter na arquitetura os padrões que se justificarem pelo comportamento observado.

## Arquitetura-alvo proposta

A API pode continuar como monólito modular enquanto o processamento ganha um worker executável separado, no mesmo repositório. Isso permite ajustar a capacidade de processamento independentemente da API. A extração de outros serviços depende de evidências de carga, falhas ou necessidade de operação independente.

```mermaid
flowchart LR
    C[Cliente] -->|HTTP| A[API NestJS]
    A -->|SSE de resposta| C
    A --> B[(PostgreSQL e pgvector)]
    A --> F[(Armazenamento de arquivos)]
    B -->|Outbox| R[Publicador]
    R --> Q[RabbitMQ]
    Q --> W[Worker de documentos]
    W --> F
    W -->|Estado, trechos e vetores| B
    W -->|Embeddings| IA[OpenAI API]
    A -->|Geração com contexto| IA
    Q -->|Eventos de conclusão| N[Notificações e métricas]
```

- **Ingestão.** Após salvar o arquivo, a API registra o documento e a intenção de processamento na mesma transação do banco. Um publicador envia a intenção ao RabbitMQ. O worker extrai texto, divide o conteúdo, gera embeddings e persiste os resultados. Só confirma a mensagem após persistir o desfecho. Eventos de conclusão podem usar a mesma abordagem de outbox.
- **Consulta com RAG.** O módulo de chat valida o acesso ao projeto, recupera trechos indexados daquele projeto e envia o contexto ao provedor de IA. A resposta inclui referências às fontes. O histórico fica associado ao usuário e ao projeto quando a etapa multiusuário estiver disponível.
- **Operação.** Medir latência HTTP, tempo de processamento, idade dos trabalhos pendentes, falhas e retentativas. Quando houver IA, acompanhar também tempo até o primeiro trecho, consumo de tokens e custo estimado.

## Decisões

| Decisão | Estado | Justificativa ou ponto a validar |
| --- | --- | --- |
| Começar com TypeScript e NestJS em monólito modular | Diretriz definida | Trabalhar fronteiras e contratos com um único backend. |
| Simular o processamento antes de integrar IA | Diretriz definida | Isolar o efeito dos padrões de comunicação. |
| PostgreSQL com TypeORM e fila em memória no primeiro experimento | **Proposta** | Separar a persistência dos estados da execução da fila. Verificar se a perda de trabalhos no reinício é aceitável durante o ensaio. |
| RabbitMQ, worker separado e outbox na etapa durável | **Proposta** | Recuperar trabalhos aceitos e permitir retentativas. Validar tratamento de mensagens duplicadas, falhas definitivas e custo operacional. |
| Armazenamento de arquivos separado na arquitetura-alvo | **Proposta** | Dar acesso ao mesmo arquivo à API e ao worker. Escolher a solução e a política de retenção junto do deploy. |
| pgvector e OpenAI API para o MVP com IA | **Proposta** | Reusar PostgreSQL e integrar um provedor inicialmente. Validar recuperação, latência, custo e tratamento dos dados enviados. |
| SSE para streaming, WebSocket para avaliar interação bidirecional | **Proposta** | Medir o comportamento dos dois fluxos antes de adotar WebSocket para notificações. |
| Docker, Jest, OpenTelemetry e GitHub Actions introduzidos por etapa | **Proposta** | Planejar ambiente reproduzível, testes, instrumentação e CI/CD conforme cada entrega. Avaliar Redis quando medições justificarem cache ou controle de requisições. |

Registrar as decisões validadas e seus trade-offs em ADRs quando a implementação começar.

[Voltar ao README](../README.md) · [Requisitos](requirements.md)
