import { createServer } from 'node:http';
import { listOrders } from './orders.js';

createServer((req, res) => {
  if (req.method === 'GET' && req.url === '/orders') {
    res.setHeader('content-type', 'application/json');
    res.end(JSON.stringify(listOrders()));
    return;
  }
  res.statusCode = 404;
  res.end();
}).listen(3000);
