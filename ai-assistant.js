// Simple AI Assistant (frontend only)
const chatBox = document.getElementById('chat-box');
const input = document.getElementById('chat-input');
const form = document.getElementById('chat-form');

form.onsubmit = async function(e) {
    e.preventDefault();
    const userMsg = input.value.trim();
    if (!userMsg) return;
    addMessage('You', userMsg);
    input.value = '';
    addMessage('AI', '...');
    const aiMsg = await getAIResponse(userMsg);
    // Replace the last '...' message with the real response
    const msgs = chatBox.getElementsByClassName('msg');
    if (msgs.length > 0) msgs[msgs.length - 1].innerHTML = `<b>AI:</b> ${aiMsg}`;
};

function addMessage(sender, text) {
    const msg = document.createElement('div');
    msg.className = 'msg';
    msg.innerHTML = `<b>${sender}:</b> ${text}`;
    chatBox.appendChild(msg);
    chatBox.scrollTop = chatBox.scrollHeight;
}

async function getAIResponse(userMsg) {
    try {
        const res = await fetch('/chat', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ message: userMsg })
        });
        const data = await res.json();
        return data.response || '[No response]';
    } catch (e) {
        return '[Error: Could not reach backend]';
    }
}
