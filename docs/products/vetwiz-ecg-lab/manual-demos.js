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


const placementDemo = document.querySelector('.placement-demo');
if (placementDemo) {
    const video = placementDemo.querySelector('video');
    const controls = placementDemo.querySelector('.power-demo__controls');
    const stages = [...controls.querySelectorAll('[data-start]')];

    const syncStage = () => {
        const index = stages.findLastIndex((button) => Number(button.dataset.start) <= video.currentTime);
        stages.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    };

    const playFrom = (time) => {
        video.currentTime = time;
        video.play().catch(() => {});
    };

    video.defaultPlaybackRate = 41 / 31.25;
    video.playbackRate = video.defaultPlaybackRate;
    video.addEventListener('timeupdate', syncStage);
    video.addEventListener('seeked', syncStage);
    stages.forEach((button) => button.addEventListener('click', () => playFrom(Number(button.dataset.start))));
    controls.querySelector('[data-placement-replay]').addEventListener('click', () => playFrom(0));
    syncStage();
    controls.hidden = false;
}
