const revealItems = document.querySelectorAll('.reveal');

if ('IntersectionObserver' in window && revealItems.length > 0) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                observer.unobserve(entry.target);
            }
        });
    });

    document.documentElement.classList.add('reveal-ready');
    revealItems.forEach((item) => revealObserver.observe(item));
}

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const finePointer = window.matchMedia('(pointer: fine)').matches;
const cards = Array.from(document.querySelectorAll('.projects'));

if (!prefersReducedMotion && finePointer && cards.length > 0) {
    const maxTiltDeg = 8;
    const ease = 0.12;

    // 1. Track which card is currently hovered and notify src/scene3d.js
    let activeHoveredCard = null;

    function setCardHoverState(isHovered, card = null) {
        window.dispatchEvent(
            new CustomEvent('portfolio:card-hover', {
                detail: { hovered: isHovered, card }
            })
        );
    }

    // 2. Initialize per-card tilt + light sheen targets and current lerped values
    const states = cards.map((card) => {
        const state = {
            card,
            targetX: 0,
            targetY: 0,
            currentX: 0,
            currentY: 0,
            targetSheenX: 50,
            targetSheenY: 50,
            currentSheenX: 50,
            currentSheenY: 50,
            targetOpacity: 0,
            currentOpacity: 0,
            active: false
        };

        card.addEventListener('pointerenter', () => {
            state.active = true;
            state.targetOpacity = 1;
            activeHoveredCard = card;
            setCardHoverState(true, card);
        });

        card.addEventListener('pointermove', (event) => {
            const rect = card.getBoundingClientRect();
            const px = Math.min(Math.max((event.clientX - rect.left) / rect.width, 0), 1);
            const py = Math.min(Math.max((event.clientY - rect.top) / rect.height, 0), 1);

            const nx = px * 2 - 1;
            const ny = py * 2 - 1;

            state.targetY = nx * maxTiltDeg;
            state.targetX = -ny * maxTiltDeg;
            state.targetSheenX = px * 100;
            state.targetSheenY = py * 100;
        });

        card.addEventListener('pointerleave', () => {
            state.active = false;
            state.targetX = 0;
            state.targetY = 0;
            state.targetOpacity = 0;

            if (activeHoveredCard === card) {
                activeHoveredCard = null;
                setCardHoverState(false, null);
            }
        });

        return state;
    });

    function lerp(start, end, amount) {
        return start + (end - start) * amount;
    }

    // 3. Smoothly update CSS custom properties on every animation frame
    function updateCards() {
        for (const state of states) {
            state.currentX = lerp(state.currentX, state.targetX, ease);
            state.currentY = lerp(state.currentY, state.targetY, ease);
            state.currentSheenX = lerp(state.currentSheenX, state.targetSheenX, ease);
            state.currentSheenY = lerp(state.currentSheenY, state.targetSheenY, ease);
            state.currentOpacity = lerp(state.currentOpacity, state.targetOpacity, ease);

            if (!state.active) {
                if (Math.abs(state.currentX) < 0.01) state.currentX = 0;
                if (Math.abs(state.currentY) < 0.01) state.currentY = 0;
                if (state.currentOpacity < 0.01) state.currentOpacity = 0;
            }

            state.card.style.setProperty('--tilt-x', `${state.currentX.toFixed(2)}deg`);
            state.card.style.setProperty('--tilt-y', `${state.currentY.toFixed(2)}deg`);
            state.card.style.setProperty('--sheen-x', `${state.currentSheenX.toFixed(1)}%`);
            state.card.style.setProperty('--sheen-y', `${state.currentSheenY.toFixed(1)}%`);
            state.card.style.setProperty('--sheen-opacity', state.currentOpacity.toFixed(3));
        }

        requestAnimationFrame(updateCards);
    }

    requestAnimationFrame(updateCards);
}