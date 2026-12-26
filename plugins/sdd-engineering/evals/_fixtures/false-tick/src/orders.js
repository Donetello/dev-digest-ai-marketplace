const orders = [
  { id: 1, customer: 'Ada', status: 'paid', items: [{ sku: 'A1', price: 10, quantity: 2 }] },
  { id: 2, customer: 'Linus', status: 'cancelled', items: [{ sku: 'B2', price: 5, quantity: 1 }] },
];

export const listOrders = () => orders;

export const orderTotal = (order) => order.items.reduce((sum, item) => sum + item.price, 0);
