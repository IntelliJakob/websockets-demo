let stompClient = null;
let username = null;

const statusIndicator = document.getElementById('status-indicator');
const usernamePage = document.getElementById('username-page');
const chatPage = document.getElementById('chat-page');
const usernameForm = document.getElementById('username-form');
const messageForm = document.getElementById('message-form');
const messagesArea = document.getElementById('messages');
const usernameInput = document.getElementById('username');
const messageInput = document.getElementById('message');
const disconnectBtn = document.getElementById('disconnect-btn');
const testEchoBtn = document.getElementById('test-echo-btn');
const testBroadcastBtn = document.getElementById('test-broadcast-btn');
const refreshStatsBtn = document.getElementById('refresh-stats-btn');
const statsPanel = document.getElementById('stats-panel');
const statsContent = document.getElementById('stats-content');

usernameForm.addEventListener('submit', connect, true);
messageForm.addEventListener('submit', sendMessage, true);
disconnectBtn.addEventListener('click', disconnect);
testEchoBtn.addEventListener('click', testEcho);
testBroadcastBtn.addEventListener('click', testBroadcast);
refreshStatsBtn.addEventListener('click', refreshStats);

function connect(event) {
    event.preventDefault();
    username = usernameInput.value.trim();

    if (username) {
        const socket = new SockJS('/ws');
        stompClient = Stomp.over(socket);
        stompClient.debug = function(str) {
            console.log('STOMP Debug:', str);
        };
        const connectHeaders = { username };
        stompClient.connect(connectHeaders, onConnected, onError);
    }
}

function onConnected() {
    stompClient.subscribe('/topic/messages', onMessageReceived);
    stompClient.subscribe('/user/queue/echo', onEchoReceived);
    stompClient.send("/app/chat.addUser",
        {},
        JSON.stringify({sender: username, type: 'JOIN'})
    );
    usernamePage.style.display = 'none';
    chatPage.style.display = 'block';
    updateConnectionStatus(true);
}

function onError(error) {
    console.error('Could not connect to WebSocket server. Please refresh and try again!', error);
    updateConnectionStatus(false);
    alert('Could not connect to WebSocket server. Please refresh and try again!');
}

function sendMessage(event) {
    event.preventDefault();
    const messageContent = messageInput.value.trim();

    if (messageContent && stompClient && stompClient.connected) {
        const chatMessage = {
            sender: username,
            content: messageContent,
            type: 'CHAT'
        };

        stompClient.send("/app/chat", {}, JSON.stringify(chatMessage));
        messageInput.value = '';
    }
}

function onMessageReceived(payload) {
    const message = JSON.parse(payload.body);
    displayMessage(message);
}

function onPrivateMessage(payload) {
    let message = payload.body;
    try {
        const parsedMessage = JSON.parse(message);
        if (parsedMessage.content) {
            message = parsedMessage.content;
        } else if (typeof parsedMessage === 'string') {
            message = parsedMessage;
        }
    } catch (e) {}
    return message;
}

function displayMessage(message) {
    const messageElement = document.createElement('div');
    messageElement.classList.add('message');

    if (message.type === 'JOIN') {
        messageElement.classList.add('event-message');
        messageElement.textContent = message.sender + ' joined!';
    } else if (message.type === 'LEAVE') {
        messageElement.classList.add('event-message');
        messageElement.textContent = message.sender + ' left!';
    } else {
        const senderSpan = document.createElement('span');
        senderSpan.classList.add('message-sender');
        senderSpan.textContent = message.sender + ': ';
        messageElement.appendChild(senderSpan);
        messageElement.appendChild(document.createTextNode(message.content));
    }

    messagesArea.appendChild(messageElement);
    messagesArea.scrollTop = messagesArea.scrollHeight;
}

function onEchoReceived(payload) {
    let message = payload.body;
    try {
        const parsedMessage = JSON.parse(message);
        message = parsedMessage.content || parsedMessage;
    } catch (e) {}
    displayPrivateMessage(message, 'Echo', '#d4edda');
}

function displayPrivateMessage(message, label = 'Private', bgColor = '#fff3cd') {
    const messageElement = document.createElement('div');
    messageElement.classList.add('message');
    messageElement.style.backgroundColor = bgColor;
    messageElement.style.border = '1px solid #ccc';
    messageElement.style.padding = '8px';
    messageElement.style.marginTop = '5px';
    messageElement.style.borderRadius = '4px';

    const senderSpan = document.createElement('span');
    senderSpan.classList.add('message-sender');
    senderSpan.style.fontWeight = 'bold';
    senderSpan.textContent = `[${label}]:`;

    messageElement.appendChild(senderSpan);
    messageElement.appendChild(document.createTextNode(' ' + message));

    messagesArea.appendChild(messageElement);
    messagesArea.scrollTop = messagesArea.scrollHeight;
}

function disconnect() {
    if (stompClient && stompClient.connected) {
        stompClient.disconnect(() => {
            console.log('Disconnected');
        });
    }
    updateConnectionStatus(false);
    usernamePage.style.display = 'block';
    chatPage.style.display = 'none';
    messagesArea.innerHTML = '';
}

function updateConnectionStatus(connected) {
    if (connected) {
        statusIndicator.classList.remove('status-disconnected');
        statusIndicator.classList.add('status-connected');
    } else {
        statusIndicator.classList.remove('status-connected');
        statusIndicator.classList.add('status-disconnected');
    }
}

function refreshStats() {
    fetch('/api/ws-stats')
        .then(response => response.json())
        .then(data => {
            const lines = [];
            lines.push(`Total Users: ${data.totalUsers}`);
            const active = Array.isArray(data.activeUsers) && data.activeUsers.length > 0 ? data.activeUsers.join(', ') : 'keine';
            lines.push(`Active Users: ${active}`);
            lines.push(`Timestamp: ${new Date(data.timestamp).toLocaleTimeString()}`);
            statsContent.textContent = lines.join('\n');
            statsPanel.style.display = 'block';
            displayPrivateMessage('Stats aktualisiert. Siehe Panel unten.', 'Stats', '#e2e3e5');
        })
        .catch(error => {
            console.error('Error fetching stats:', error);
            displayPrivateMessage('Fehler beim Laden der Stats.', 'Stats', '#f8d7da');
        });
}

function testEcho() {
    if (stompClient && stompClient.connected) {
        stompClient.send("/app/echo", {}, "Echo test message from " + username);
    }
}

function testBroadcast() {
    if (stompClient && stompClient.connected) {
        stompClient.send("/app/broadcast-to-all-users", {}, "Broadcast message to all users");
    }
}

function createLabeledHandler(label, bgColor) {
    return function(payload) {
        const message = onPrivateMessage(payload);
        displayPrivateMessage(message, label, bgColor);
    };
}
