# Januário Leads — uso pessoal

Diretriz de 29/11/2026: ferramenta privada para a prospecção do proprietário. Não planejar lançamento público, assinaturas, níveis de acesso comerciais, onboarding aberto, checkout ou captação de usuários.

## Manter
- Login e autorização explícita em private_access; apenas a conta do proprietário.
- Dashboard, Meus Leads, Buscar Leads, informações de prospecção, oportunidades, mensagens, financeiro, gestão comercial e configurações. Gestão comercial é destinada aos clientes do proprietário, não à venda do Januário Leads.
- Geoapify e Google Places para buscas manuais; Geoapify para revisão rotativa das pesquisas após 240 horas, respeitando cotas.
- Dados existentes, histórico, RLS, isolamento por usuário, backups, limites de API e ambiente de testes (inativo quando não necessário).
- Overture arquivado, fora da busca ativa. Sem novas importações em massa.
- Hospedagem Lovable sincronizada com GitHub; sem Vercel.

## Retirado
Homepage comercial, produto, cadastro público, simulador de planos, documentação de lançamento e tarefas de divulgação. A função antiga staging-plan-preview está descontinuada no código e retorna 410; o ambiente de homologação está inativo, portanto não reativá-lo só para publicar a descontinuação.

## Operação
O endereço inicial encaminha ao login. Configuração local de Auth desabilita signup e login anônimo; conferir também as configurações do Auth hospedado no Dashboard, pois config.toml não altera sozinho o projeto remoto. Não tornar a aplicação publicamente utilizável. Manter o endereço publicado acessível para o login do proprietário.
