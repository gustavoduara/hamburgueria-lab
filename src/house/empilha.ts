import type { House } from './types'

// A casa padrão. Tudo é fictício: nome, endereço, bairros, horários e taxas.
// O cardápio dela é o padrão de data/ingredients, data/readyBurgers e data/products.
const empilha: House = {
  id: 'empilha',
  name: 'Empilha',
  the: 'a Empilha',
  tagline: 'Hamburgueria de montar',
  title: 'Empilha · Hamburgueria de montar',
  description: 'Monte o seu hambúrguer e veja cada camada cair em 3D, da chapa até o embrulho. Projeto de portfólio de uma hamburgueria fictícia.',
  brand: { kind: 'empilha' },

  order: { kind: 'simulado' },

  street: 'Rua das Chapas Quentes, 240',
  district: 'Vila Gergelim',
  city: 'Cidade Fictícia (SP)',
  addressNote: 'Endereço inventado para o projeto.',
  pickupTime: '15–20 min',
  hours: [
    { day: 1, name: 'Segunda', shifts: [] },
    { day: 2, name: 'Terça', shifts: [['18:00', '23:00']] },
    { day: 3, name: 'Quarta', shifts: [['18:00', '23:00']] },
    { day: 4, name: 'Quinta', shifts: [['18:00', '23:00']] },
    { day: 5, name: 'Sexta', shifts: [['18:00', '00:00']] },
    { day: 6, name: 'Sábado', shifts: [['18:00', '00:00']] },
    { day: 0, name: 'Domingo', shifts: [['12:00', '22:00']] },
  ],
  hoursNote: 'Como os pedidos são simulados, dá para testar o site a qualquer hora.',
  neighborhoods: [
    { id: 'gergelim', name: 'Vila Gergelim', fee: 490, time: '25–35 min' },
    { id: 'picles', name: 'Jardim dos Picles', fee: 690, time: '30–40 min' },
    { id: 'brasa', name: 'Alto da Brasa', fee: 890, time: '35–50 min' },
    { id: 'mostarda', name: 'Parque Mostarda', fee: 990, time: '40–55 min' },
  ],

  cover: {
    title: 'Do seu jeito, camada por camada.',
    text: 'Escolha pão, carne, queijo e o resto. A gente empilha na sua frente, em 3D, antes de embrulhar.',
  },
  story:
    'A Empilha nasceu de uma chapa de ferro, duas espátulas e a mania de montar o lanche do jeito certo: pão selado, carne no ponto, queijo derretendo e cada camada no seu lugar. Aqui você escolhe tudo e acompanha a montagem em 3D, até o burger ser embrulhado.',
  about: {
    title: 'Projeto de portfólio',
    text: 'A Empilha não existe: restaurante, cardápio, preços, bairros e endereço são fictícios. Os pedidos são só uma simulação. O site não pede cartão, telefone nem endereço, e nada é cobrado.',
  },
  footer:
    'A Empilha é uma hamburgueria fictícia, criada como projeto de portfólio. Cardápio, preços e endereço são inventados, e nenhum pedido é enviado ou cobrado.',
}

export default empilha
