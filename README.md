# Empilha · Hamburgueria Lab

Site de uma hamburgueria fictícia, a **Empilha**, em que a pessoa monta o próprio hambúrguer e vê cada camada cair em 3D, da chapa até o embrulho. Projeto de portfólio.

> Restaurante, cardápio, preços, bairros e endereço são inventados. O pedido é só uma simulação: o site não pede cartão, telefone nem endereço, e nada é enviado ou cobrado.

## O que dá para fazer

**Montador (a parte principal)**

- Seis etapas: pão, carne (tipo, ponto e de 1 a 3 carnes), queijo, saladas e extras, molhos e finalização. Cada etapa tem limite próprio e o preço muda na hora.
- Cada ingrediente aparece em 3D ao ser escolhido: cai com gravidade e dá um quique pequeno. Ao tirar um, ele sai pela lateral e os de cima descem e se acomodam. Colocado no meio da pilha, ele desliza para dentro e os de cima sobem para abrir espaço.
- Antes de ir para o pão, a carne passa pela chapa: cai crua, sela soltando fumaça, a espátula vira, as marcas da grelha aparecem e o queijo derrete por cima. Ao seguir para as saladas, carne e queijo voam em arco até o pão.
- Os molhos saem de bisnagas em 3D, com rótulo da casa, que desenham o zigue-zague por cima do burger.
- Tocar no hambúrguer separa as camadas na vertical, com o nome de cada ingrediente. Dá para girar com o mouse, com o dedo ou com as setas do teclado.
- Na finalização, o pão de cima fecha o burger (com bandeirinha, se escolhida). Ao adicionar à sacola, ele é embrulhado em papel kraft ou xadrez, com o selo da marca.
- Dois botões no fim: **Adicionar e finalizar** e **Adicionar e continuar pedindo**.

**Ingredientes feitos por código** (nenhuma foto, logo ou modelo 3D baixado da internet)

- Pães com brilho de pão pincelado, gergelim espalhado sobre a cúpula, fubá no australiano e miolo poroso (dourado quando selado na manteiga).
- Carnes com textura de carne moída, borda irregular e marcas de chapa; a cor muda com o ponto. Frango empanado e burger vegetal têm aparência própria.
- Queijo que amolece: as pontas caem pela borda da carne e os pingos escorrem.
- Bacon ondulado, alface crespa com nervuras, rodelas de tomate com sementes, anéis de cebola roxa, picles ondulado, ovo frito, onion rings empanadas e jalapeño.

**Site**

- Página inicial no estilo de app de entrega: capa, busca, categorias e as seções do cardápio.
- Burgers da casa que se montam em 3D na página de cada um e podem ser personalizados no montador.
- Acompanhamentos, bebidas e sobremesas com página própria e opções (tamanho, sabor).
- Sacola salva no navegador, finalização simulada e confirmação com uma animação feita em **Remotion**: o burger é embrulhado e vai para a sacola de papel, com o resumo ao lado.
- Tela de carregamento com a logo no meio e um círculo de progresso ao trocar de página, abrir um produto, colocar na sacola e enviar o pedido. Ela nunca cobre ingrediente caindo: a montagem só começa depois que a tela some, e ao adicionar à sacola ela espera os ingredientes terminarem de cair.
- Logo própria: o "e" de "empilha" desenhado como um hambúrguer (pão com gergelim, carne e queijo escorrendo).

## Celulares e desempenho

- Funciona a partir de 360 px de largura, sem rolagem lateral. No montador, a prévia fica presa no topo enquanto as opções rolam por baixo.
- O 3D (three.js) e o Remotion ficam em arquivos separados e só são baixados quando necessários. Medidas do build atual (compactado com gzip):
  - arquivo inicial: ~91 KB
  - 3D: ~265 KB, baixado só no montador e nas páginas dos burgers (o download começa quando a pessoa encosta num link que leva até lá)
  - animação do pedido (Remotion): ~116 KB, só na confirmação
- **Modo leve automático:** liga sozinho em aparelhos modestos (pouca memória ou poucos núcleos, ou economia de dados) ou quando o 3D fica abaixo de 28 quadros por segundo. Tira sombras, reflexos e antisserrilhado, reduz a resolução e o número de detalhes (sementes, fumaça, voltas das peças).
- **Modo leve manual:** botão no canto do palco 3D e no rodapé. A escolha fica salva.
- **Modo parado:** se mesmo no modo leve ficar abaixo de 12 quadros por segundo, o burger aparece pronto e parado, com um botão **Religar animações**.
- **Plano B:** sem WebGL 2, ou se o 3D falhar, aparece uma ilustração do mesmo burger (desenhada em SVG a partir das mesmas camadas) e o pedido continua funcionando.
- **Pausa:** fora da tela, com a aba escondida ou sem nada acontecendo, o 3D para de desenhar e a última imagem continua visível.
- **Tempo real:** toda animação é calculada a partir do tempo decorrido (queda, quique, molas, chapa, embrulho), então chega ao mesmo lugar com 60 ou com 5 quadros por segundo. Só se veem menos passos intermediários.
- **Menos movimento:** com a preferência do sistema ligada, tudo aparece no lugar sem animação e a animação do pedido mostra o último quadro.

### Opções de teste no endereço

Valem antes ou depois do `#`, por exemplo `http://localhost:5173/?fps#/montar`:

| Opção | O que faz |
| --- | --- |
| `?fps` | mostra um contador: ritmo da página, quadros do 3D, modo, resolução, triângulos e chamadas de desenho |
| `?leve` | força o modo leve |
| `?completo` | força o modo completo (e desliga a troca automática) |
| `?parado` | força o modo parado (burger pronto, sem animação) |
| `?sem3d` | finge que o aparelho não tem 3D, para ver a ilustração do plano B |

Para abrir no celular pela mesma rede Wi‑Fi: `npm run dev -- --host` e use o endereço "Network" que aparecer.

## Como rodar

Requer Node.js 20.19 ou mais novo (ou 22.12+), por causa do Vite 8.

```bash
npm install
npm run dev
```

Outros comandos:

```bash
npm run build     # confere os tipos e gera a pasta dist
npm run preview   # abre a versão de produção gerada
```

O build usa caminhos relativos e rotas com `#` (`#/montar`, `#/sacola`), então funciona em hospedagem estática sem configuração de servidor.

## Tecnologias

- [Vite](https://vite.dev/), [React 19](https://react.dev/) e TypeScript
- [three.js](https://threejs.org/) com [react-three-fiber](https://r3f.docs.pmnd.rs/)
- [Remotion](https://www.remotion.dev/) (Player) para a animação do pedido
- [wouter](https://github.com/molefrog/wouter) para as rotas
- Fonte Bricolage Grotesque, instalada pelo npm ([@fontsource](https://fontsource.org/))

## Estrutura

```
src/
  brand/       logo (SVG) e desenho da logo em canvas para as texturas
  burger/      regras do burger: configuração, limites, preço, camadas e descrição
  data/        cardápio, burgers da casa, acompanhamentos e dados da casa (fictícios)
  components/  layout, ícones, ilustrações em SVG, tela de carregamento, contador ?fps
  pages/       páginas (início, montador, burger, produto, sacola, finalização, pedido, a casa)
  stage/       palco do 3D: carregamento sob demanda, plano B, qualidade e modo parado
  state/       sacola, pedido, avisos e tela de carregamento
  three/       cena 3D (carregada à parte): ingredientes, chapa, pilha, embrulho, câmera
  video/       animação do pedido com Remotion
  styles/      estilos por área
```

## Licenças e créditos

- Logo, ilustrações, ícones, texturas e modelos 3D foram desenhados por código para este projeto.
- Fonte Bricolage Grotesque: SIL Open Font License, distribuída pelo pacote `@fontsource-variable/bricolage-grotesque`.
- O Remotion tem licença própria: é gratuito para pessoas físicas e empresas pequenas. Veja [remotion.dev/license](https://www.remotion.dev/license) antes de qualquer uso comercial.
