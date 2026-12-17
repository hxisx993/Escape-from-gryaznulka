const GAME_W = 1920, GAME_H = 1080;
const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: GAME_W,
    height: GAME_H,
    pixelArt: true,
    roundPixels: true,
    backgroundColor: '#1b1b26',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH, fullscreenTarget: 'game' },
    physics: { default: 'arcade', arcade: { debug: false, fps: 60 } },
    scene: [MenuScene, SettingsScene, IntroScene, GameScene, RoofScene, BossScene, ResultScene]
});
