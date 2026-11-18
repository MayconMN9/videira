# CampoTexto

Campo de texto com rótulo fixo acima, ajuda abaixo e estado de erro com ícone e frase.

## Quando usar

- Cadastro do visitante, perfil, inscrição em evento e formulários do painel.
- Para valores em dinheiro, use o teclado numérico do sistema e mostre o valor formatado (veja FolhaContribuir).

## O que você fornece

- Rótulo curto e sempre visível; o placeholder é só um exemplo, nunca o rótulo.
- O tipo de teclado e o preenchimento automático certos: telefone, e-mail, nome, CEP.
- Ajuda opcional e, no erro, uma frase que diz como corrigir.

## Regras

- Campo em `bg-elevated-2` com borda `border-control`, `radius-md` e altura `touch-min`.
- Placeholder em `label-tertiary`; ajuda em `label-secondary`.
- Erro: borda de 2px em `status-danger` e frase em `status-danger` com ícone, além de `aria-invalid="true"`.
- Valide ao sair do campo, não a cada letra. Nunca apague o que a pessoa digitou.
