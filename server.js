const { program } = require('commander');
const http = require('http');
const fs = require('fs');
const path = require('path');

// Налаштування аргументів командного рядка
program
  .requiredOption('-h, --host <type>', 'адреса сервера')
  .requiredOption('-p, --port <number>', 'порт сервера')
  .requiredOption('-c, --cache <path>', 'шлях до директорії кешу')
  .parse(process.argv);

const options = program.opts();

// Створення директорії кешу, якщо її немає (Вимога Частини 1)
if (!fs.existsSync(options.cache)) {
    fs.mkdirSync(options.cache, { recursive: true });
    console.log(`Директорія ${options.cache} створена.`);
}

// Створення простого сервера через модуль http
const server = http.createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'text/plain' });
    res.end('Server is running...\n');
});

// Запуск сервера на хості та порту з аргументів
server.listen(options.port, options.host, () => {
    console.log(`Сервер запущено: http://${options.host}:${options.port}`);
    console.log(`Кеш зберігається у: ${options.cache}`);
});