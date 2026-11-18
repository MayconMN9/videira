# FolhaContribuir

Folha para contribuir com Pix: tipo, valor, quem recebe e o botão de copiar o código.

## Quando usar

- Ao tocar "Contribuir" no Início, numa campanha oficial ou em Você › Minhas contribuições.
- Sempre como folha sobre a tela atual, para a pessoa não perder o contexto. Nunca como aba.

## O que você fornece

- O tipo: Dízimo, Oferta ou Campanha. Só aparecem campanhas criadas no painel, com o selo "Campanha oficial".
- O valor, digitado num teclado numérico com centavos automáticos. Dízimo não sugere valores; oferta pode ter atalhos.
- O nome e o CNPJ da igreja, vindos do cadastro da igreja. O membro nunca digita a chave.
- O código Pix com identificador próprio, gerado pelo servidor para esta contribuição.

## Regras

- O principal é "Copiar código Pix" em largura cheia (`vg-btn-primary vg-btn-block`). "Mostrar QR Code" fica logo abaixo, como botão simples, para pagar por outro aparelho.
- Quem recebe fica num bloco `bg-elevated-2`, seguido da frase "Confira este nome no app do seu banco."
- A nota antigolpe fica sempre visível, em `label-secondary`: a igreja nunca pede dinheiro por mensagem particular ou vaquinha.
- O valor usa 34pt, peso 700 e números tabulares, em `label-primary`, sem cor de destaque.
- Depois de copiar, mostre "Código copiado" por um instante. Quando o banco confirmar, troque o conteúdo pelo estado "Recebido", com o selo `vg-selo-sucesso` e a vibração de sucesso.
- Nada de pressão: sem contagem regressiva, sem ranking e sem lembrar quanto a pessoa deu antes.
- No iPhone, o pagamento acontece no app do banco, fora do nosso app. Não colete cartão dentro do app.
