// Dashboard Interactivity

// Mood selection
document.querySelectorAll('.mood-btn').forEach(btn => {
    btn.addEventListener('click', function() {
        const mood = this.dataset.mood;
        
        // Visual feedback
        document.querySelectorAll('.mood-btn').forEach(b => b.style.opacity = '0.5');
        this.style.opacity = '1';
        
        // Simulate saving
        setTimeout(() => {
            showNotification('Mood logged successfully! 🎉');
            document.querySelectorAll('.mood-btn').forEach(b => b.style.opacity = '1');
        }, 500);
    });
});

// Timer functionality
let timerInterval;
let timeRemaining = 600; // 10 minutes in seconds
let isTimerRunning = false;

const timerDisplay = document.querySelector('.timer-value');
const timerRing = document.querySelector('.timer-ring circle:last-child');
const startButton = document.querySelector('.start-timer');

document.querySelectorAll('.timer-preset').forEach(btn => {
    btn.addEventListener('click', function() {
        if (isTimerRunning) return;
        
        const minutes = parseInt(this.dataset.time);
        timeRemaining = minutes * 60;
        
        document.querySelectorAll('.timer-preset').forEach(b => b.classList.remove('active'));
        this.classList.add('active');
        
        updateTimerDisplay();
    });
});

startButton.addEventListener('click', function() {
    if (isTimerRunning) {
        // Pause timer
        clearInterval(timerInterval);
        isTimerRunning = false;
        this.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M8 5V19L19 12L8 5Z" fill="currentColor"/>
            </svg>
            Resume Session
        `;
    } else {
        // Start timer
        isTimerRunning = true;
        this.innerHTML = `
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <rect x="6" y="4" width="4" height="16" fill="currentColor"/>
                <rect x="14" y="4" width="4" height="16" fill="currentColor"/>
            </svg>
            Pause Session
        `;
        
        timerInterval = setInterval(() => {
            timeRemaining--;
            updateTimerDisplay();
            
            if (timeRemaining <= 0) {
                clearInterval(timerInterval);
                isTimerRunning = false;
                showNotification('Mindfulness session complete! 🧘');
                startButton.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                        <path d="M8 5V19L19 12L8 5Z" fill="currentColor"/>
                    </svg>
                    Start Session
                `;
                
                // Reset to selected preset
                const activePreset = document.querySelector('.timer-preset.active');
                if (activePreset) {
                    timeRemaining = parseInt(activePreset.dataset.time) * 60;
                    updateTimerDisplay();
                }
            }
        }, 1000);
    }
});

function updateTimerDisplay() {
    const minutes = Math.floor(timeRemaining / 60);
    const seconds = timeRemaining % 60;
    timerDisplay.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}`;
    
    // Update ring progress
    const totalTime = parseInt(document.querySelector('.timer-preset.active').dataset.time) * 60;
    const progress = (timeRemaining / totalTime) * 534; // 534 is circumference
    timerRing.style.strokeDashoffset = 534 - progress;
}

// Quick actions
document.querySelectorAll('.action-item').forEach(item => {
    item.addEventListener('click', function() {
        const actionName = this.querySelector('h3').textContent;
        showNotification(`Starting "${actionName}"...`);
        
        // Add animation
        this.style.transform = 'scale(0.95)';
        setTimeout(() => {
            this.style.transform = '';
        }, 200);
    });
});

// Notification system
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

// Animate bars on load
window.addEventListener('load', () => {
    document.querySelectorAll('.bar-fill').forEach((bar, index) => {
        bar.style.animationDelay = `${index * 0.1}s`;
    });
});
