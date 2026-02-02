// Ghost Chat Interactivity

const chatInput = document.getElementById('chatInput');
const sendBtn = document.getElementById('sendBtn');
const chatMessages = document.getElementById('chatMessages');
const typingIndicator = document.querySelector('.typing-indicator');

// Sample AI responses for demo
const aiResponses = [
    "I hear you. It's completely normal to feel this way. Would you like to talk more about what's causing these feelings?",
    "Thank you for sharing that with me. Your feelings are valid, and it's brave of you to open up. What would help you feel better right now?",
    "That sounds really challenging. Remember, you're not alone in this. Would you like me to suggest some coping techniques?",
    "I understand. Sometimes just talking about it can help. How long have you been feeling this way?",
    "It's okay to not be okay. Let's take this one step at a time. What's the most pressing thing on your mind right now?"
];

// Auto-resize textarea
chatInput.addEventListener('input', function () {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 150) + 'px';
});

// Send message on Enter (but allow Shift+Enter for new line)
chatInput.addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        sendMessage();
    }
});

// Send button click
sendBtn.addEventListener('click', sendMessage);

function sendMessage() {
    const message = chatInput.value.trim();

    if (!message) return;

    // Add user message
    addMessage(message, 'user');

    // Clear input
    chatInput.value = '';
    chatInput.style.height = 'auto';

    // Show typing indicator
    typingIndicator.style.display = 'flex';
    scrollToBottom();

    // Simulate AI response
    setTimeout(() => {
        typingIndicator.style.display = 'none';
        const response = aiResponses[Math.floor(Math.random() * aiResponses.length)];
        addMessage(response, 'bot');
    }, 1500 + Math.random() * 1000);
}

function addMessage(text, type) {
    const messageDiv = document.createElement('div');
    messageDiv.className = `message ${type}-message`;

    const currentTime = new Date().toLocaleTimeString('en-US', {
        hour: 'numeric',
        minute: '2-digit'
    });

    if (type === 'bot') {
        messageDiv.innerHTML = `
            <div class="message-avatar">
                <svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <circle cx="32" cy="32" r="28" fill="url(#avatar-gradient-${Date.now()})"/>
                    <path d="M32 20C32 20 40 25 40 32C40 38 35 42 32 45C29 42 24 38 24 32C24 25 32 20 32 20Z" fill="white" fill-opacity="0.3"/>
                    <circle cx="28" cy="28" r="2" fill="white"/>
                    <circle cx="36" cy="28" r="2" fill="white"/>
                    <path d="M26 34C28 36 30 37 32 37C34 37 36 36 38 34" stroke="white" stroke-width="2" stroke-linecap="round"/>
                    <defs>
                        <linearGradient id="avatar-gradient-${Date.now()}" x1="4" y1="4" x2="60" y2="60" gradientUnits="userSpaceOnUse">
                            <stop stop-color="#a855f7"/>
                            <stop offset="1" stop-color="#ec4899"/>
                        </linearGradient>
                    </defs>
                </svg>
            </div>
            <div class="message-content">
                <div class="message-bubble">
                    <p>${escapeHtml(text)}</p>
                </div>
                <span class="message-time">${currentTime}</span>
            </div>
        `;
    } else {
        messageDiv.innerHTML = `
            <div class="message-content">
                <div class="message-bubble">
                    <p>${escapeHtml(text)}</p>
                </div>
                <span class="message-time">${currentTime}</span>
            </div>
        `;
    }

    chatMessages.appendChild(messageDiv);
    scrollToBottom();
}

function scrollToBottom() {
    chatMessages.scrollTop = chatMessages.scrollHeight;
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Conversation starters
document.querySelectorAll('.starter-btn').forEach(btn => {
    btn.addEventListener('click', function () {
        const text = this.querySelector('span').textContent;
        chatInput.value = text;
        chatInput.focus();

        // Auto-send after a brief delay
        setTimeout(() => {
            sendMessage();
        }, 300);
    });
});

// Quick action buttons
document.querySelectorAll('.quick-action-btn').forEach(btn => {
    btn.addEventListener('click', function () {
        const action = this.textContent.trim();

        if (action === 'Breathe') {
            addMessage("I'd like to try a breathing exercise", 'user');
            setTimeout(() => {
                typingIndicator.style.display = 'none';
                addMessage("Let's do a 4-7-8 breathing exercise together:\n\n1. Breathe in through your nose for 4 seconds\n2. Hold your breath for 7 seconds\n3. Exhale slowly through your mouth for 8 seconds\n\nLet's do this 4 times. I'll guide you through it.", 'bot');
            }, 1000);
        } else if (action === 'Ground') {
            addMessage("I need help grounding myself", 'user');
            setTimeout(() => {
                typingIndicator.style.display = 'none';
                addMessage("Let's try the 5-4-3-2-1 grounding technique:\n\nName:\n5 things you can see\n4 things you can touch\n3 things you can hear\n2 things you can smell\n1 thing you can taste\n\nTake your time. Start with what you can see around you.", 'bot');
            }, 1000);
        } else if (action === 'Help') {
            addMessage("I need crisis resources", 'user');
            setTimeout(() => {
                typingIndicator.style.display = 'none';
                addMessage("I'm here to help. If you're in crisis, please reach out to:\n\n🆘 National Suicide Prevention Lifeline: 988\n📞 Crisis Text Line: Text HOME to 741741\n🌐 International Association for Suicide Prevention: https://www.iasp.info/resources/Crisis_Centres/\n\nThese services are available 24/7. You deserve support.", 'bot');
            }, 1000);
        }

        typingIndicator.style.display = 'flex';
        scrollToBottom();
    });
});

// New chat button
document.querySelector('.new-chat-btn').addEventListener('click', function () {
    if (confirm('Start a new conversation? Your current chat will be cleared (but never stored).')) {
        // Clear all messages except the welcome message
        const messages = chatMessages.querySelectorAll('.message');
        messages.forEach((msg, index) => {
            if (index > 0) msg.remove();
        });

        chatInput.value = '';
        chatInput.style.height = 'auto';

        // Add notification
        showNotification('New conversation started');
    }
});

function showNotification(message) {
    const notification = document.createElement('div');
    notification.style.cssText = `
        position: fixed;
        top: 100px;
        right: 30px;
        background: linear-gradient(135deg, #a855f7 0%, #ec4899 100%);
        color: white;
        padding: 1rem 1.5rem;
        border-radius: 12px;
        box-shadow: 0 10px 30px rgba(168, 85, 247, 0.3);
        z-index: 10000;
        animation: slideInRight 0.3s ease-out;
        font-family: var(--font-body);
        font-weight: 500;
    `;
    notification.textContent = message;

    document.body.appendChild(notification);

    setTimeout(() => {
        notification.style.animation = 'slideOutRight 0.3s ease-out';
        setTimeout(() => notification.remove(), 300);
    }, 3000);
}

// Add CSS animations
const style = document.createElement('style');
style.textContent = `
    @keyframes slideInRight {
        from {
            transform: translateX(400px);
            opacity: 0;
        }
        to {
            transform: translateX(0);
            opacity: 1;
        }
    }
    
    @keyframes slideOutRight {
        from {
            transform: translateX(0);
            opacity: 1;
        }
        to {
            transform: translateX(400px);
            opacity: 0;
        }
    }
`;
document.head.appendChild(style);

// Focus input on load
window.addEventListener('load', () => {
    chatInput.focus();
});
