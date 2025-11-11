const { Server } = require('socket.io');
const http = require('http');
const fs = require('fs');
const path = require('path');

const server = http.createServer((req, res) => {
    const filePath = req.url === '/' ? 'index.html' : req.url;
    const fullPath = path.join(__dirname, 'public', filePath);

    fs.readFile(fullPath, (err, content) => {
        if (err) {
            res.writeHead(404);
            res.end('404 Not Found');
        } else {
            
            res.end(content);
        }
    });
});

const io = new Server(server); 

const clients = new Map();

function sendUserList() {
    const users = Array.from(clients.values()).map(u => u.name);
    io.emit('userlist', users);
}

function broadcast(event, data, sender = null) {
    if (sender) {
        sender.broadcast.emit(event, data);
    } else {
        io.emit(event, data);
    }
}

function getOnlineNames() {
    return Array.from(clients.values()).map(u => u.name);
}

function findSocketByName(name) {
    for (const [socket, user] of clients.entries()) {
        if (user.name === name) {
            return socket;
        }
    }
    return null;
}

io.on('connection', (socket) => {
    socket.on('message', (data) => {
        
        if (data.type === 'join') {
            const name = data.name?.trim(); 
            if (!name) return;

            
            const color = data.color?.trim();
            
            clients.set(socket, { name, color });

            const online = getOnlineNames().filter(n => n !== name);
            if (online.length === 0) {
                socket.emit('message', { type: 'system', text: 'Добро пожаловать. Вы первый в чате.' });
            } else {
                socket.emit('message', { type: 'system', text: `Добро пожаловать. В чате уже присутствуют: ${online.join(', ')}.` });
            }

            broadcast('message', { type: 'system', text: `${name} присоединился к чату.` });
            sendUserList();

        } else if (data.type === 'chat') {
            const user = clients.get(socket);
            const FullText = user.name + ': ' + data.text;
            if (user) {
                broadcast('message', { type: 'chat', text: FullText, color: user.color });
            }

        } else if (data.type === 'private') {
            const sender = clients.get(socket);
            const targetName = data.to;
            
            if (!sender) return;

            const targetSocket = findSocketByName(targetName);
            if (targetSocket) {
                
                targetSocket.emit('message', { 
                    type: 'private', 
                    text: data.text, 
                    from: sender.name,
                    color: sender.color
                });
                
                socket.emit('message', { 
                    type: 'private', 
                    text: `[Вы -> ${targetName}]: ${data.text}`, 
                    color: 'green' 
                });
            } else {
                socket.emit('message', { 
                    type: 'system', 
                    text: `Пользователь ${targetName} не найден.` 
                });
            }
        }
    });

    socket.on('disconnect', () => {
        const user = clients.get(socket);
        if (user) {
            clients.delete(socket);
            broadcast('message', { type: 'system', text: `${user.name} нас покинул.` });
            sendUserList();
        }
        console.log('Пользователь отключился:', socket.id);
    });
});

server.listen(3000, () => console.log('Сервер запущен на http://localhost:3000'));