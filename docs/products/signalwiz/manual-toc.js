(() => {
    const toc = document.querySelector('[data-scroll-toc="manual"]');
    const header = document.querySelector('.doc-header');
    const desktop = matchMedia('(min-width: 1024px)');
    const entries = Array.from(toc.querySelectorAll('a[href^="#"], summary[data-chapter]'), link => ({
        link,
        section: document.getElementById((link.dataset.chapter || link.hash).slice(1))
    }));

    toc.querySelectorAll('summary[data-chapter]').forEach(summary => {
        // 모바일에서는 하위 목차를 먼저 펼치고 본문 이동을 따로 선택한다.
        const jump = document.createElement('a');
        jump.href = summary.dataset.chapter;
        jump.className = 'chapter-link';
        jump.textContent = '본문으로';
        jump.setAttribute('aria-label', summary.textContent + ' 본문으로');
        summary.prepend(jump);
        summary.addEventListener('click', () => {
            if (desktop.matches && !summary.parentElement.open) location.hash = summary.dataset.chapter;
        });
    });

    function revealTarget() {
        const target = document.getElementById(location.hash.slice(1))?.closest('section.doc-section');
        const entry = entries.find(({ section }) => section === target);
        // 하위 항목으로 직접 이동하면 모델과 상위 장의 목차를 함께 펼친다.
        let group = entry?.link.closest('.manual-toc-group');
        while (group) {
            group.open = true;
            group = group.parentElement.closest('.manual-toc-group');
        }
    }

    let active;
    function highlight() {
        const line = header.getBoundingClientRect().bottom + 32;
        const atEnd = scrollY + innerHeight >= document.documentElement.scrollHeight - 1;
        let current = entries[0].link;
        for (const { link, section } of entries) {
            if (!atEnd && section.getBoundingClientRect().top > line) break;
            current = link;
        }
        if (active === current) return;
        active?.classList.remove('is-active');
        active?.removeAttribute('aria-current');
        active = current;
        active.classList.add('is-active');
        active.setAttribute('aria-current', 'location');
    }

    revealTarget();
    highlight();
    window.addEventListener('hashchange', revealTarget);
    window.addEventListener('scroll', highlight, { passive: true });
    window.addEventListener('resize', highlight);
    window.addEventListener('load', highlight);
})();
