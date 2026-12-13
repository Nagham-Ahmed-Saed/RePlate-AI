const initialProviders = [
  {
    id: 1,
    name: 'Green Restaurant',
    type: 'Restaurant',
    location: 'Tanta',
    food: 'Cooked meals',
    quantity: 25,
    expiry: '2026-11-25',
  },
  {
    id: 2,
    name: 'Sunrise Hotel',
    type: 'Hotel',
    location: 'Tanta',
    food: 'Bakery items',
    quantity: 12,
    expiry: '2026-11-24',
  },
]

const initialRecipients = [
  {
    id: 1,
    name: 'Hope Charity',
    type: 'Charity',
    location: 'Tanta',
    food: 'Cooked meals',
    quantity: 30,
    neededBy: '2026-11-25',
  },
]


export { initialProviders, initialRecipients }
