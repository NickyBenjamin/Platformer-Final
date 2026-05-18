class WinScene extends Phaser.Scene {
  constructor() {
    super({ key: 'WinScene' });
  }

  create() {
    const { width, height } = this.scale;

    // translucent background
    this.add.rectangle(width / 2, height / 2, width, height, 0x000000, 0.6);

    // Title
    this.add
      .text(width / 2, height / 2 - 80, 'You Win!', {
        fontSize: '48px',
        color: '#ffffff',
        fontFamily: 'Arial'
      })
      .setOrigin(0.5);

    // Restart button
    const btn = this.add
      .text(width / 2, height / 2 + 20, 'Restart Game', {
        fontSize: '28px',
        color: '#000000',
        backgroundColor: '#ffffff',
        padding: { x: 20, y: 10 }
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.restartGame());

    // keyboard shortcut
    this.input.keyboard.once('keydown-R', () => this.restartGame());

    // hover effect
    btn.on('pointerover', () => btn.setStyle({ backgroundColor: '#dddddd' }));
    btn.on('pointerout', () => btn.setStyle({ backgroundColor: '#ffffff' }));
  }

  restartGame() {
    const tryStart = (key) => {
      if (this.scene.get(key)) {
        this.scene.start(key);
        return true;
      }
      return false;
    };

    if (tryStart('Game') || tryStart('Main') || tryStart('Play')) return;

    if (this.sys.game && this.sys.game.config && this.sys.game.config.scene) {
      const firstScene = Array.isArray(this.sys.game.config.scene)
        ? this.sys.game.config.scene[0]
        : this.sys.game.config.scene;
      if (typeof firstScene === 'string') this.scene.start(firstScene);
      else if (firstScene && firstScene.key) this.scene.start(firstScene.key);
      else window.location.reload();
    } else {
      window.location.reload();
    }
  }
}