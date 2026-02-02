// About Page Interactivity

// Animate stats on scroll
const observerOptions = {
    threshold: 0.5,
    rootMargin: '0px 0px -100px 0px'
};

const statsObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            animateValue(entry.target);
            statsObserver.unobserve(entry.target);
        }
    });
}, observerOptions);

document.querySelectorAll('.stat-number').forEach(stat => {
    statsObserver.observe(stat);
});

function animateValue(element) {
    const text = element.textContent;
    const hasPlus = text.includes('+');
    const hasSlash = text.includes('/');
    const is247 = text.includes('24/7');

    if (is247) {
        element.style.opacity = '0';
        setTimeout(() => {
            element.style.transition = 'opacity 0.5s ease-out';
            element.style.opacity = '1';
        }, 100);
        return;
    }

    if (hasSlash) {
        // Handle rating (4.9/5)
        const [rating] = text.split('/');
        const target = parseFloat(rating);
        animateNumber(element, 0, target, 1500, 1, hasSlash ? '/5' : '');
        return;
    }

    const numText = text.replace(/[^0-9.]/g, '');
    let target = parseFloat(numText);
    let suffix = '';

    if (text.includes('K')) {
        target = target * 1000;
        suffix = 'K+';
    } else if (text.includes('M')) {
        target = target * 1000000;
        suffix = 'M+';
    } else if (hasPlus) {
        suffix = '+';
    }

    animateNumber(element, 0, target, 2000, suffix.includes('K') ? 1000 : 1000000, suffix);
}

function animateNumber(element, start, end, duration, divisor, suffix) {
    const startTime = performance.now();

    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);

        // Easing function
        const easeOutQuart = 1 - Math.pow(1 - progress, 4);
        const current = start + (end - start) * easeOutQuart;

        if (suffix.includes('K') || suffix.includes('M')) {
            element.textContent = (current / divisor).toFixed(0) + suffix;
        } else if (suffix.includes('/')) {
            element.textContent = current.toFixed(1) + suffix;
        } else {
            element.textContent = Math.floor(current) + suffix;
        }

        if (progress < 1) {
            requestAnimationFrame(update);
        }
    }

    requestAnimationFrame(update);
}

// Add parallax effect to floating elements
let mouseX = 0;
let mouseY = 0;

document.addEventListener('mousemove', (e) => {
    mouseX = (e.clientX / window.innerWidth - 0.5) * 2;
    mouseY = (e.clientY / window.innerHeight - 0.5) * 2;
});

function updateParallax() {
    document.querySelectorAll('.floating-element').forEach((element, index) => {
        const speed = (index + 1) * 10;
        const x = mouseX * speed;
        const y = mouseY * speed;

        element.style.transform = `translate(${x}px, ${y}px)`;
    });

    requestAnimationFrame(updateParallax);
}

updateParallax();

// Value cards hover effect
document.querySelectorAll('.value-card').forEach(card => {
    card.addEventListener('mouseenter', function () {
        this.style.transform = 'translateY(-8px) scale(1.02)';
    });

    card.addEventListener('mouseleave', function () {
        this.style.transform = '';
    });
});

// Smooth scroll for any anchor links
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function (e) {
        e.preventDefault();
        const target = document.querySelector(this.getAttribute('href'));
        if (target) {
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        }
    });
});
