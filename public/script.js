let socket;
let username = null;

const messagesDiv = document.getElementById('messages');
const input = document.getElementById('input');
const sendBtn = document.getElementById('send');
const usersList = document.getElementById('users-list');

function connect() {
    console.log('1. Функция connect() вызвана');
    socket = io('http://localhost:3000');

    socket.on('connect', () => {
        
        if (!username) {
            
            username = prompt('Введите ваше имя:');
            const color = prompt('Выберите цвет (например, red, blue, yellow):', 'black');
            if (username && color) {
                socket.emit('message', { type: 'join', name: username, color: color });
            } else {
                alert('Имя и цвет обязательны!');
                socket.disconnect();
                connect();
            }
        }
    });


    socket.on('userlist', (users) => {
        usersList.innerHTML = '';
        users.forEach(name => {
            const li = document.createElement('li');
            li.textContent = name;


            li.onclick = () => {
                input.value = `/msg ${name} `;
                input.focus();
            };
            usersList.appendChild(li);
        });

    })
    socket.on('message', (data) => {
        const p = document.createElement('p');
        p.style.margin = '5px';
        p.style.padding = '5px';
        p.style.border = '1px solid grey';

        if (data.type === 'system') {
            p.style.color = 'gray';
        }
        else if (data.type === 'chat') {
            p.style.color = data.color || 'black';
        }
        else if (data.type === 'private') {

            p.style.color = 'green'

        }
        p.textContent = data.text;
        messagesDiv.appendChild(p);
        messagesDiv.scrollTop = messagesDiv.scrollHeight;

    })
    socket.on('disconnect', () => {
        setTimeout(connect, 1000);
    });


};


function sendMessage() {
    const text = input.value.trim();
    if (!text || !socket.connected) {
        return;
    }

    if (text.startsWith('/msg ')) {
        const parts = text.slice(5).split(' ');
        const target = parts[0];
        const privateText = parts.slice(1).join(' ');
        socket.emit('message', { type: 'private', to: target, text: privateText });
    } else {

        socket.emit('message', { type: 'chat', text });
    }

    input.value = '';
}


sendBtn.onclick = sendMessage;
input.onkeypress = (e) => {
    if (e.key === 'Enter') sendMessage();
};

connect();