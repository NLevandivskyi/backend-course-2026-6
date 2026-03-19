const { program } = require('commander');
const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const bodyParser = require('body-parser');
program
  .requiredOption('-h, --host <type>', 'адреса сервера')
  .requiredOption('-p, --port <number>', 'порт сервера')
  .requiredOption('-c, --cache <path>', 'шлях до директорії кешу')
  .parse(process.argv);

const options = program.opts();
const app = express();
if (!fs.existsSync(options.cache)) {
    fs.mkdirSync(options.cache, { recursive: true });
}

const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, options.cache),
    filename: (req, file, cb) => cb(null, Date.now() + path.extname(file.originalname))
});
const upload = multer({ storage });

app.use(express.json()); 
app.use(bodyParser.urlencoded({ extended: true })); 
app.use(express.static('public')); 
let inventory = [];
app.post('/register', upload.single('photo'), (req, res) => {
    const { inventory_name, description } = req.body;
    if (!inventory_name) {
        return res.status(400).send('Bad Request: name is required');
    }
    const newItem = {
        id: Date.now().toString(),
        inventory_name,
        description: description || "",
        photo: req.file ? req.file.filename : null
    };
    inventory.push(newItem);
    res.status(201).json(newItem);
});

app.get('/inventory', (req, res) => {
    const list = inventory.map(item => ({
        ...item,
        photo_url: item.photo ? `http://${options.host}:${options.port}/inventory/${item.id}/photo` : null
    }));
    res.status(200).json(list);
});

app.get('/inventory/:id', (req, res) => {
    const item = inventory.find(i => i.id === req.params.id);
    if (!item) return res.status(404).send('Not Found');
    res.status(200).json({
        ...item,
        photo_url: item.photo ? `http://${options.host}:${options.port}/inventory/${item.id}/photo` : null
    });
});

app.put('/inventory/:id', (req, res) => {
    const item = inventory.find(i => i.id === req.params.id);
    if (!item) return res.status(404).send('Not Found');
    
    const { inventory_name, description } = req.body;
    if (inventory_name) item.inventory_name = inventory_name;
    if (description) item.description = description;
    
    res.status(200).json(item);
});

app.get('/inventory/:id/photo', (req, res) => {
    const item = inventory.find(i => i.id === req.params.id);
    if (!item || !item.photo) return res.status(404).send('Photo Not Found');
    res.setHeader('Content-Type', 'image/jpeg');
    res.sendFile(path.resolve(options.cache, item.photo));
});

app.delete('/inventory/:id', (req, res) => {
    const index = inventory.findIndex(i => i.id === req.params.id);
    if (index === -1) return res.status(404).send('Not Found');
    inventory.splice(index, 1);
    res.status(200).send('Deleted');
});

app.post('/search', (req, res) => {
    const { id, has_photo } = req.body;
    const item = inventory.find(i => i.id === id);
    if (!item) return res.status(404).send('Not Found');

    let response = { ...item };
    if (has_photo !== 'on') delete response.photo; 
    res.status(200).json(response);
});

app.listen(options.port, options.host, () => {
    console.log(`Server: http://${options.host}:${options.port}`);
});