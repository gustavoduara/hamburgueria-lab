const formatter = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' })

// Recebe centavos e devolve "R$ 12,50".
export const money = (cents: number) => formatter.format(cents / 100)

// Para preços de adicionais: "grátis" ou "+ R$ 2,50".
export const plusPrice = (cents: number) => (cents === 0 ? 'grátis' : `+ ${money(cents)}`)

// Diferença em relação ao burger da casa: "incluso", "+ R$ 5,00" ou "- R$ 3,00".
export const changePrice = (cents: number) => (cents === 0 ? 'incluso' : `${cents > 0 ? '+' : '-'} ${money(Math.abs(cents))}`)

// Taxa de entrega: valor, "grátis" ou "a confirmar" (null).
export const feeLabel = (cents: number | null) => (cents === null ? 'a confirmar' : cents === 0 ? 'grátis' : money(cents))
