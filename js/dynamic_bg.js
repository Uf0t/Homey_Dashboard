/**
 * Dynamisk dag- och natthimmel + 24-timmarsklocka
 */
function initSkyElements() {
    const starsContainer = document.getElementById('stars-container');
    const cloudsContainer = document.getElementById('clouds-container');

    for (let i = 0; i < DASHBOARD_CONFIG.starCount; i++) {
        const star = document.createElement('div');
        star.className = 'star';
        const size = (Math.random() * 2.5 + 1).toFixed(1);
        star.style.width = `${size}px`;
        star.style.height = `${size}px`;
        star.style.left = `${(Math.random() * 100).toFixed(2)}%`;
        star.style.top = `${(Math.random() * 72).toFixed(2)}%`;
        star.style.setProperty('--duration', `${(Math.random() * 3.5 + 2).toFixed(1)}s`);
        star.style.setProperty('--delay', `${(Math.random() * 4).toFixed(1)}s`);
        star.style.setProperty('--min-opacity', (Math.random() * 0.35 + 0.1).toFixed(2));
        starsContainer.appendChild(star);
    }

    DASHBOARD_CONFIG.clouds.forEach((cfg) => {
        const cloud = document.createElement('div');
        cloud.className = 'cloud';
        cloud.style.top = cfg.top;
        cloud.style.width = cfg.width;
        cloud.style.height = cfg.height;
        cloud.style.animationDuration = cfg.duration;
        cloud.style.animationDelay = cfg.delay;
        cloudsContainer.appendChild(cloud);
    });
}

function lerpColor(hex1, hex2, t) {
    const c1 = parseInt(hex1.slice(1), 16);
    const c2 = parseInt(hex2.slice(1), 16);
    const r1 = (c1 >> 16) & 255, g1 = (c1 >> 8) & 255, b1 = c1 & 255;
    const r2 = (c2 >> 16) & 255, g2 = (c2 >> 8) & 255, b2 = c2 & 255;
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    return `rgb(${r}, ${g}, ${b})`;
}

function updateSkyForTime(decimalHours) {
    const skyCanvas = document.getElementById('sky-canvas');
    const starsContainer = document.getElementById('stars-container');
    const cloudsContainer = document.getElementById('clouds-container');
    const sunEl = document.getElementById('sun');
    const moonEl = document.getElementById('moon');
    const timeLabelEl = document.getElementById('time-of-day-label');
    const keyframes = DASHBOARD_CONFIG.skyKeyframes;

    let prev = keyframes[0];
    let next = keyframes[keyframes.length - 1];

    for (let i = 0; i < keyframes.length - 1; i++) {
        if (decimalHours >= keyframes[i].hour && decimalHours <= keyframes[i + 1].hour) {
            prev = keyframes[i];
            next = keyframes[i + 1];
            break;
        }
    }

    const span = (next.hour - prev.hour) || 1;
    const t = (decimalHours - prev.hour) / span;

    const topColor = lerpColor(prev.top, next.top, t);
    const midColor = lerpColor(prev.mid, next.mid, t);
    const botColor = lerpColor(prev.bot, next.bot, t);

    skyCanvas.style.background = `linear-gradient(180deg, ${topColor} 0%, ${midColor} 58%, ${botColor} 100%)`;

    const starOpacity = prev.stars + (next.stars - prev.stars) * t;
    const cloudOpacity = prev.clouds + (next.clouds - prev.clouds) * t;
    starsContainer.style.opacity = starOpacity.toFixed(2);
    cloudsContainer.style.opacity = cloudOpacity.toFixed(2);
    timeLabelEl.textContent = t < 0.5 ? prev.label : next.label;

    // Solens bana (kl 05:30 – 19:30)
    const sunStart = 5.5;
    const sunEnd = 19.5;
    if (decimalHours >= sunStart && decimalHours <= sunEnd) {
        const sunProgress = (decimalHours - sunStart) / (sunEnd - sunStart);
        const sunX = 10 + sunProgress * 80;
        const sunY = 82 - Math.sin(sunProgress * Math.PI) * 64;
        sunEl.style.left = `${sunX}%`;
        sunEl.style.top = `${sunY}%`;
        sunEl.style.opacity = Math.min(1, Math.sin(sunProgress * Math.PI) * 3.5).toFixed(2);
    } else {
        sunEl.style.opacity = '0';
    }

    // Månens bana (kl 18:30 – 06:30)
    let moonProgress = -1;
    if (decimalHours >= 18.5) {
        moonProgress = (decimalHours - 18.5) / 12.0;
    } else if (decimalHours <= 6.5) {
        moonProgress = (decimalHours + 5.5) / 12.0;
    }

    if (moonProgress >= 0 && moonProgress <= 1) {
        const moonX = 12 + moonProgress * 76;
        const moonY = 80 - Math.sin(moonProgress * Math.PI) * 60;
        moonEl.style.left = `${moonX}%`;
        moonEl.style.top = `${moonY}%`;
        moonEl.style.opacity = Math.min(1, Math.sin(moonProgress * Math.PI) * 3.5).toFixed(2);
    } else {
        moonEl.style.opacity = '0';
    }
}

function updateClock() {
    const now = new Date();
    const hours = now.getHours();
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();

    const pad = (n) => String(n).padStart(2, '0');
    document.getElementById('clock-time').textContent = `${pad(hours)}:${pad(minutes)}`;
    document.getElementById('clock-seconds').textContent = pad(seconds);

    const dayName = DASHBOARD_CONFIG.svDays[now.getDay()];
    const dayNum = now.getDate();
    const monthName = DASHBOARD_CONFIG.svMonths[now.getMonth()];
    document.getElementById('clock-date').textContent = `${dayName} ${dayNum} ${monthName}`;

    const decimalHours = hours + minutes / 60 + seconds / 3600;
    updateSkyForTime(decimalHours);
}

document.addEventListener('DOMContentLoaded', () => {
    initSkyElements();
    updateClock();
    setInterval(updateClock, 1000);
});