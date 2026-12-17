// 환경설정 카드 안의 사진은 슬라이드 없이 위아래로 이어 보여 준다.
document.querySelectorAll('.shot-slider:not(#settings-cards .shot-slider)').forEach((slider) => {
    const slides = Array.from(slider.children);
    const controls = document.createElement('div');
    controls.className = 'shot-slider-controls';

    const slideCaptions = slides.map((slide) => slide.querySelector('figcaption')?.textContent.trim() ?? '');
    const caption = document.createElement('p');
    caption.className = 'shot-slider-caption';
    let openReportImage;
    if (slider.classList.contains('report-example-slider')) {
        const dialog = document.createElement('dialog');
        dialog.className = 'report-example-dialog';
        dialog.setAttribute('aria-label', '검진 보고서 예시 확대');
        const close = document.createElement('button');
        close.type = 'button';
        close.className = 'btn btn--outline';
        close.textContent = '닫기';
        close.addEventListener('click', () => dialog.close());
        const pageLabel = document.createElement('span');
        pageLabel.setAttribute('aria-live', 'polite');

        const toolbar = document.createElement('div');
        toolbar.className = 'report-example-toolbar';
        toolbar.append(close, pageLabel);

        const viewport = document.createElement('div');
        viewport.className = 'report-example-viewport';

        const pageButton = (label, arrow) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'btn btn--outline';
            button.setAttribute('aria-label', label);
            button.textContent = arrow;
            return button;
        };
        const previousPage = pageButton('이전 보고서 페이지', '←');
        const nextPage = pageButton('다음 보고서 페이지', '→');
        const viewer = document.createElement('div');
        viewer.className = 'report-example-viewer';
        viewer.append(previousPage, viewport, nextPage);
        dialog.append(toolbar, viewer);
        document.body.append(dialog);

        let pageIndex;
        const showPage = (index) => {
            if (index < 0 || index >= slides.length) return;
            pageIndex = index;
            const preview = slides[index].querySelector('.app-shot').cloneNode(true);
            preview.removeAttribute('role');
            preview.removeAttribute('tabindex');
            preview.removeAttribute('aria-label');
            viewport.replaceChildren(preview);
            viewport.scrollTop = 0;
            pageLabel.textContent = (index + 1) + ' / ' + slides.length;
            previousPage.disabled = index === 0;
            nextPage.disabled = index === slides.length - 1;
        };

        previousPage.addEventListener('click', () => showPage(pageIndex - 1));
        nextPage.addEventListener('click', () => showPage(pageIndex + 1));
        dialog.addEventListener('keydown', (event) => {
            if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
            event.preventDefault();
            showPage(pageIndex + (event.key === 'ArrowLeft' ? -1 : 1));
        });

        openReportImage = (trigger) => {
            if (!trigger || dialog.open) return;
            showPage(slides.indexOf(trigger.closest('figure')));
            dialog.showModal();
        };

        for (const slide of slides) {
            const trigger = slide.querySelector('.app-shot');
            trigger.setAttribute('role', 'button');
            trigger.tabIndex = 0;
            trigger.setAttribute('aria-label', slide.querySelector('figcaption').textContent + ' 확대');
            trigger.addEventListener('click', () => openReportImage(trigger));
            trigger.addEventListener('keydown', (event) => {
                if (event.key !== 'Enter' && event.key !== ' ') return;
                event.preventDefault();
                openReportImage(trigger);
            });
        }
    }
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
        const index = currentIndex();
        previous.disabled = index === 0;
        next.disabled = index === slides.length - 1;
        const text = slideCaptions[index];
        if (caption.textContent !== text) caption.textContent = text;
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
            drag = {
                x: event.clientX,
                index: currentIndex(),
                offset: slider.scrollLeft,
                trigger: event.target.closest('.app-shot[role="button"]'),
            };
            slider.classList.add('is-dragging');
            slider.setPointerCapture(event.pointerId);
        });

        slider.addEventListener('pointermove', (event) => {
            if (drag) slider.scrollLeft = drag.offset + drag.x - event.clientX;
        });

        const finishDrag = (event, canceled) => {
            if (!drag) return;
            const distance = drag.x - event.clientX;
            const trigger = drag.trigger;
            const direction = !canceled && Math.abs(distance) >= 35 ? Math.sign(distance) : 0;
            const index = Math.max(0, Math.min(slides.length - 1, drag.index + direction));
            drag = undefined;
            slider.classList.remove('is-dragging');
            slider.scrollLeft = slideOffset(slides[index]);
            updateControls();
            if (!canceled && Math.abs(distance) < 5) openReportImage?.(trigger);
        };

        slider.addEventListener('pointerup', (event) => finishDrag(event, false));
        slider.addEventListener('pointercancel', (event) => finishDrag(event, true));
        slider.addEventListener('lostpointercapture', (event) => finishDrag(event, true));
    }

    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    slider.addEventListener('scroll', updateControls, { passive: true });
    if (slides.length !== 2 || !slider.closest('.document-quick-guide')) {
        controls.append(previous, next);
        slider.after(controls);
    }
    if (slideCaptions.some(Boolean)) {
        slider.classList.add('has-external-caption');
        slider.after(caption);
    }
    updateControls();
});


const chapterContainer = document.querySelector('.document-manual .doc-main');
if (chapterContainer) {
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
    chapters[0].before(navigation[0].nav);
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
    toc.querySelectorAll('summary[data-chapter]').forEach((summary) => {
        summary.addEventListener('click', () => {
            if (!summary.parentElement.open) goToChapter(summary.dataset.chapter);
        });
    });
    const tocEntries = Array.from(toc.querySelectorAll('a[href^="#"], summary[data-chapter]'), (link) => ({
        link,
        target: document.getElementById((link.dataset.chapter || link.hash).slice(1))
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

const powerDemo = document.querySelector('.power-demo');
if (powerDemo) {
    const controls = powerDemo.querySelector('.power-demo__controls');
    const stages = Array.from(controls.querySelectorAll('[data-caption]'));
    const caption = powerDemo.querySelector('.power-demo__caption');
    const play = controls.querySelector('[data-power-play]');
    const stageDurations = [1550, 1850, 1450, 2800];
    let stage = 0;
    let timer;

    const showStage = (index) => {
        stage = index;
        powerDemo.dataset.stage = String(index + 1);
        caption.textContent = stages[index].dataset.caption;
        stages.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    };

    const pause = () => {
        window.clearTimeout(timer);
        timer = undefined;
        play.textContent = '재생';
    };

    const advance = () => {
        if (stage === stages.length - 1) {
            pause();
            return;
        }
        showStage(stage + 1);
        timer = window.setTimeout(advance, stageDurations[stage]);
    };

    const start = () => {
        pause();
        play.textContent = '일시정지';
        timer = window.setTimeout(advance, stageDurations[stage]);
    };

    stages.forEach((button, index) => button.addEventListener('click', () => {
        pause();
        showStage(index);
    }));
    controls.querySelector('[data-power-replay]').addEventListener('click', () => {
        showStage(0);
        start();
    });
    play.addEventListener('click', () => {
        if (timer !== undefined) {
            pause();
            return;
        }
        if (stage === stages.length - 1) showStage(0);
        start();
    });
    showStage(0);
    controls.hidden = false;
}
