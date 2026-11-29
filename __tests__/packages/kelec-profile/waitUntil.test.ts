import { waitUntil } from "../../../src/packages/kelec-profile/services/waitUntil";

/** Horloge et images simulées : chaque image avance le temps de 16 ms. */
const fakeFrames = () => {
    let time = 0;
    let frames = 0;
    return {
        now: () => time,
        nextFrame: (callback: () => void) => {
            frames++;
            time += 16;
            callback();
        },
        frames: () => frames,
    };
};

test('se résout tout de suite si la condition est déjà vraie', async () => {
    const clock = fakeFrames();
    await waitUntil(() => true, 1000, clock.nextFrame, clock.now);
    expect(clock.frames()).toBe(0);
});

test('vérifie à chaque image jusqu\'à ce que la condition soit vraie', async () => {
    const clock = fakeFrames();
    let checks = 0;
    await waitUntil(() => ++checks === 3, 1000, clock.nextFrame, clock.now);
    expect(checks).toBe(3);
    expect(clock.frames()).toBe(2);
});

test('abandonne après le délai', async () => {
    const clock = fakeFrames();
    await waitUntil(() => false, 100, clock.nextFrame, clock.now);
    expect(clock.now()).toBeGreaterThan(100);
    expect(clock.frames()).toBe(7); // 7 × 16 ms = 112 ms
});
