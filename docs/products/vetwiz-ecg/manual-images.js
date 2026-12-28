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


// 본문은 한 페이지로 유지하고 현재 읽는 위치에 맞춰 목차만 갱신한다.
const manualToc = document.querySelector('[data-scroll-toc="manual"]');
if (manualToc) {
    const entries = Array.from(manualToc.querySelectorAll('a[href^="#"], summary[data-chapter]'), (link) => ({
        link,
        target: document.getElementById((link.dataset.chapter || link.hash).slice(1))
    }));
    const header = document.querySelector('.doc-header');
    const desktop = matchMedia('(min-width: 1024px)');
    let activeLink;
    let tocFrame;

    manualToc.querySelectorAll('summary[data-chapter]').forEach((summary) => {
        summary.addEventListener('click', () => {
            if (!summary.parentElement.open) location.hash = summary.dataset.chapter;
        });
    });

    const updateReadingPosition = () => {
        tocFrame = 0;
        const readingLine = header.getBoundingClientRect().bottom + 40;
        const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 2;
        let current;
        for (const entry of entries) {
            if (!atEnd && entry.target.getBoundingClientRect().top > readingLine) break;
            current = entry;
        }

        if (activeLink === current?.link) return;
        const lastGroup = activeLink?.closest('.manual-toc-group');
        activeLink?.classList.remove('is-active');
        activeLink?.removeAttribute('aria-current');
        activeLink = current?.link;
        activeLink?.classList.add('is-active');
        activeLink?.setAttribute('aria-current', 'location');

        // 모바일에서는 목차가 본문 위에 있어 스크롤 중 높이가 바뀌지 않도록 한다.
        const group = activeLink?.closest('.manual-toc-group');
        if (desktop.matches && group !== lastGroup) {
            if (lastGroup) lastGroup.open = false;
            if (group) group.open = true;
        }
    };

    const scheduleReadingPosition = () => {
        if (!tocFrame) tocFrame = requestAnimationFrame(updateReadingPosition);
    };
    window.addEventListener('scroll', scheduleReadingPosition, { passive: true });
    window.addEventListener('resize', scheduleReadingPosition);
    window.addEventListener('load', scheduleReadingPosition);
    scheduleReadingPosition();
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
