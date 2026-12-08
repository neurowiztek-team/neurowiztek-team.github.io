document.querySelectorAll('.shot-slider').forEach((slider) => {
    const slides = Array.from(slider.children);
    const controls = document.createElement('div');
    controls.className = 'shot-slider-controls';

    const previous = document.createElement('button');
    previous.type = 'button';
    previous.className = 'btn btn--outline';
    previous.textContent = slider.dataset.previousLabel || '← 이전 이미지';

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'btn btn--outline';
    next.textContent = slider.dataset.nextLabel || '다음 이미지 →';

    const slideOffset = (slide) => slide.offsetLeft - slides[0].offsetLeft;
    const currentIndex = () => slides.reduce((closest, slide, index) =>
        Math.abs(slideOffset(slide) - slider.scrollLeft) < Math.abs(slideOffset(slides[closest]) - slider.scrollLeft)
            ? index : closest, 0);

    const updateControls = () => {
        previous.disabled = currentIndex() === 0;
        next.disabled = currentIndex() === slides.length - 1;
    };

    const move = (direction) => {
        const index = Math.max(0, Math.min(slides.length - 1, currentIndex() + direction));
        slider.scrollLeft = slideOffset(slides[index]);
        updateControls();
    };

    if (slider.closest('#usage')) {
        let drag;

        slider.addEventListener('dragstart', (event) => event.preventDefault());
        slider.addEventListener('pointerdown', (event) => {
            if (event.pointerType !== 'mouse' || event.button !== 0) return;
            event.preventDefault();
            drag = { x: event.clientX, index: currentIndex(), offset: slider.scrollLeft };
            slider.classList.add('is-dragging');
            slider.setPointerCapture(event.pointerId);
        });

        slider.addEventListener('pointermove', (event) => {
            if (drag) slider.scrollLeft = drag.offset + drag.x - event.clientX;
        });

        const finishDrag = (event, canceled) => {
            if (!drag) return;
            const distance = drag.x - event.clientX;
            const direction = !canceled && Math.abs(distance) >= 35 ? Math.sign(distance) : 0;
            const index = Math.max(0, Math.min(slides.length - 1, drag.index + direction));
            drag = undefined;
            slider.classList.remove('is-dragging');
            slider.scrollLeft = slideOffset(slides[index]);
            updateControls();
        };

        slider.addEventListener('pointerup', (event) => finishDrag(event, false));
        slider.addEventListener('pointercancel', (event) => finishDrag(event, true));
        slider.addEventListener('lostpointercapture', (event) => finishDrag(event, true));
    }

    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    slider.addEventListener('scroll', updateControls, { passive: true });
    controls.append(previous, next);
    slider.after(controls);
    updateControls();
});


const chapterContainer = document.querySelector('.document-manual .doc-main');
if (chapterContainer) {
    const isTry2 = document.body.classList.contains('manual-try2');
    if (isTry2) {
        const hero = chapterContainer.querySelector(':scope > .doc-hero');
        chapterContainer.parentElement.prepend(hero);
    }

    const chapters = Array.from(chapterContainer.querySelectorAll(':scope > .doc-section'));
    const usage = chapterContainer.querySelector(':scope > #usage');
    const usageCards = Array.from(usage.querySelectorAll(':scope > .doc-section'));
    const pager = chapterContainer.querySelector('.doc-pager');

    const createNavigation = () => {
        const nav = document.createElement('nav');
        nav.className = 'chapter-navigation';
        nav.setAttribute('aria-label', '설명서 카드 이동');

        const previous = document.createElement('a');
        previous.className = 'btn btn--outline';
        previous.textContent = '← 이전';

        const progress = document.createElement('span');
        progress.className = 'chapter-navigation__progress';
        progress.setAttribute('role', 'status');

        const next = document.createElement('a');
        next.className = 'btn btn--outline';
        next.textContent = '다음 →';

        nav.append(previous, progress, next);
        return { nav, previous, progress, next };
    };

    const navigation = [createNavigation(), createNavigation()];
    if (isTry2) {
        chapterContainer.before(navigation[0].nav);
    } else {
        chapters[0].before(navigation[0].nav);
    }
    pager.before(navigation[1].nav);

    const updateLink = (link, chapter) => {
        if (chapter) {
            link.href = '#' + chapter.id;
            link.setAttribute('aria-label', link.textContent + ' ' + chapter.querySelector(':scope > :is(h2, h3)').textContent.trim());
        } else {
            link.removeAttribute('href');
            link.removeAttribute('aria-label');
        }
        link.hidden = !chapter;
    };

    const updateNavigation = (current, usageIndex) => {
        const inUsage = chapters[current] === usage;
        const previousPage = (inUsage && usageCards[usageIndex - 1]) || chapters[current - 1];
        const nextPage = (inUsage && usageCards[usageIndex + 1]) || chapters[current + 1];
        // 사용방법 안의 카드를 넘겨도 페이지 번호는 전체 장(1~7) 기준으로 유지
        navigation.forEach(({ nav, previous, progress, next }) => {
            nav.setAttribute('aria-label', inUsage ? '사용방법 카드 이동' : '설명서 카드 이동');
            updateLink(previous, previousPage);
            updateLink(next, nextPage);
            progress.textContent = (current + 1) + ' / ' + chapters.length;
        });
    };

    const showChapter = () => {
        const fragment = location.hash.slice(1);
        const target = document.getElementById(fragment);
        const index = chapters.findIndex((chapter) => chapter === target || chapter.contains(target));
        if (fragment && index < 0 && chapterContainer.classList.contains('chapters-paged')) return;

        const current = Math.max(0, index);
        const currentChapter = chapters[current];
        const previousChapter = chapterContainer.querySelector('.is-current-chapter');
        if (previousChapter && previousChapter !== currentChapter) {
            // 목차에 장 자체 링크가 없어도(예: 사용방법) 그 장 안의 항목이 속한 목차 묶음은 열어 둠
            const group = tocEntries.find(({ target }) => target && currentChapter.contains(target))?.link.closest('.manual-toc-group');
            toc.querySelectorAll('.manual-toc-group[open]').forEach((entry) => {
                if (entry !== group) entry.open = false;
            });
            wheelGroup = undefined;
        }
        chapters.forEach((chapter, i) => chapter.classList.toggle('is-current-chapter', i === current));

        const usageIndex = Math.max(0, usageCards.findIndex((card) => card === target || card.contains(target)));
        usageCards.forEach((card, i) => card.classList.toggle('is-current-usage-card', i === usageIndex));
        updateNavigation(current, usageIndex);
        chapterContainer.classList.add('chapters-paged');

        if (index >= 0) {
            target.scrollIntoView({ block: 'start', behavior: 'instant' });
        }
        scheduleReadingPosition();
    };

    const goToChapter = (hash) => {
        history.pushState(null, '', hash);
        showChapter();
    };

    navigation.forEach(({ nav }) => {
        nav.addEventListener('click', (event) => {
            const link = event.target.closest('a[href]');
            if (!link || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;

            event.preventDefault();
            goToChapter(link.hash);
        });
    });

    const toc = document.querySelector('[data-scroll-toc="manual"]');
    const tocEntries = Array.from(toc.querySelectorAll('a[href^="#"]'), (link) => ({
        link,
        target: document.getElementById(link.hash.slice(1))
    }));
    const header = document.querySelector('.doc-header');
    let lastReadingWheel = -Infinity;
    let wheelGroup;
    let tocFrame = 0;
    let activeLink;

    const updateReadingPosition = () => {
        tocFrame = 0;
        const chapter = chapterContainer.querySelector('.is-current-chapter');
        const readingLine = Math.min(innerHeight * 0.4, header.getBoundingClientRect().bottom + 110);
        const visibleEntries = tocEntries.filter(({ target }) => target && chapter.contains(target) && target.getClientRects().length);
        let current = visibleEntries[0];

        for (const entry of visibleEntries) {
            if (entry.target.getBoundingClientRect().top <= readingLine) current = entry;
        }

        if (!current) return;
        if (current.link !== activeLink) {
            activeLink?.classList.remove('is-active');
            activeLink?.removeAttribute('aria-current');
            activeLink = current.link;
            activeLink.classList.add('is-active');
            activeLink.setAttribute('aria-current', 'location');
        }

        if (performance.now() - lastReadingWheel < 750) {
            const currentGroup = activeLink.closest('.manual-toc-group');
            if (currentGroup !== wheelGroup) {
                toc.querySelectorAll('.manual-toc-group[open]').forEach((group) => {
                    if (group !== currentGroup) group.open = false;
                });
                if (currentGroup) currentGroup.open = true;
                wheelGroup = currentGroup;
            }
        }
    };

    const scheduleReadingPosition = () => {
        if (!tocFrame) tocFrame = requestAnimationFrame(updateReadingPosition);
    };

    window.addEventListener('scroll', scheduleReadingPosition, { passive: true });
    window.addEventListener('resize', scheduleReadingPosition);

    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
    let wheelDirection = 0;
    let wheelDistance = 0;
    let lastWheelEvent = -Infinity;
    let pageMoveTime = -Infinity;

    const pageTarget = (chapter, direction, topInset, boundary) => {
        const pageHeight = Math.max(120, innerHeight - topInset - 36);
        const distance = Math.min(pageHeight, Math.abs(boundary - scrollY));
        const headings = chapter.querySelectorAll('h3[id], .doc-section > h3, .steps .step-title');
        let move = distance;

        for (const heading of headings) {
            const delta = direction * (heading.getBoundingClientRect().top - topInset);
            if (delta >= pageHeight * 0.75 && delta <= move) move = delta;
        }

        return scrollY + direction * move;
    };

    chapterContainer.addEventListener('wheel', (event) => {
        if (event.ctrlKey || event.shiftKey || Math.abs(event.deltaY) <= Math.abs(event.deltaX) || !event.cancelable) return;

        const chapter = chapterContainer.querySelector('.is-current-chapter');
        if (!chapter) return;

        const now = performance.now();
        const direction = Math.sign(event.deltaY);
        const usageCard = chapter === usage ? usage.querySelector('.is-current-usage-card') : null;
        const page = usageCard || chapter;
        const bounds = page.getBoundingClientRect();
        const topInset = parseFloat(getComputedStyle(page).scrollMarginTop) || 0;
        const boundary = direction > 0
            ? scrollY + bounds.bottom - innerHeight + 8
            : Math.max(0, scrollY + bounds.top - topInset);
        if (direction * (boundary - scrollY) <= 2) return;

        event.preventDefault();
        lastReadingWheel = now;
        scheduleReadingPosition();

        if (now - pageMoveTime < 420) return;
        if (direction !== wheelDirection || now - lastWheelEvent > 220) wheelDistance = 0;
        wheelDirection = direction;
        lastWheelEvent = now;

        const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? innerHeight : 1;
        wheelDistance += Math.abs(event.deltaY) * unit;
        if (wheelDistance < 36) return;

        wheelDistance = 0;
        pageMoveTime = now;

        window.scrollTo({ top: pageTarget(page, direction, topInset, boundary), behavior: reduceMotion.matches ? 'instant' : 'smooth' });
    }, { passive: false });

    showChapter();
    window.addEventListener('hashchange', () => showChapter());
}


const settingsCards = document.getElementById('settings-cards');
if (settingsCards) {
    const cards = Array.from(settingsCards.children);
    const imageFrames = cards.map((card) => {
        const image = card.querySelector(':scope > :is(figure, .shot-slider)');
        const frame = document.createElement('div');
        frame.className = 'settings-image-frame';
        image.before(frame);
        frame.append(image);
        return frame;
    });
    const controls = document.createElement('nav');
    controls.className = 'settings-card-navigation';
    controls.setAttribute('aria-label', '환경설정 카드 이동');

    const previous = document.createElement('button');
    previous.type = 'button';
    previous.className = 'btn btn--outline';
    previous.textContent = '←';
    previous.setAttribute('aria-label', '이전 설정');
    previous.setAttribute('aria-controls', settingsCards.id);

    const next = document.createElement('button');
    next.type = 'button';
    next.className = 'btn btn--outline';
    next.textContent = '→';
    next.setAttribute('aria-label', '다음 설정');
    next.setAttribute('aria-controls', settingsCards.id);

    const guidance = document.createElement('p');
    guidance.className = 'settings-card-position';

    const position = document.createElement('strong');
    position.setAttribute('role', 'status');

    const hint = document.createElement('p');
    hint.className = 'settings-card-hint';
    hint.textContent = '※ 사진 양옆 화살표로 다른 설정 항목을 볼 수 있습니다.';
    guidance.append(position);

    let current = 0;
    const alignArrows = () => {
        const frame = imageFrames[current];
        const photo = frame.querySelector('img').getBoundingClientRect();
        if (!photo.height) return;

        const center = photo.top + photo.height / 2 - frame.getBoundingClientRect().top;
        controls.style.setProperty('--settings-photo-center', center + 'px');
    };

    const photoObserver = new ResizeObserver(alignArrows);
    imageFrames.forEach((frame) => photoObserver.observe(frame.querySelector('img')));

    const showCard = () => {
        cards.forEach((card, index) => card.classList.toggle('is-current', index === current));
        previous.disabled = current === 0;
        next.disabled = current === cards.length - 1;
        position.textContent = '설정 항목 ' + (current + 1) + ' / ' + cards.length;
        imageFrames[current].append(controls);
        imageFrames[current].before(hint);
        imageFrames[current].after(guidance);
        alignArrows();
    };

    const move = (direction) => {
        current += direction;
        showCard();
        const nextFocus = direction > 0 ? (next.disabled ? previous : next) : (previous.disabled ? next : previous);
        nextFocus.focus({ preventScroll: true });
        nextFocus.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    };

    controls.append(previous, next);
    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    settingsCards.classList.add('is-paged');
    showCard();
}
