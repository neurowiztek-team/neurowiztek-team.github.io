document.querySelectorAll('.manual-toc-group > summary[data-chapter]').forEach((summary) => {
    summary.addEventListener('click', () => {
        if (!summary.parentElement.open) location.hash = summary.dataset.chapter;
    });
});
