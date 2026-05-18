class Platformer extends Phaser.Scene {
    constructor() {
        super("platformerScene");
    }

    preload() {
        this.load.setPath("./assets/Attack");
        //load all 6 pngs in the attack folder
        for (let i = 1; i <= 5; i++) {
            this.load.image(`Soldier-Attack01-${i}`, `Soldier-Attack01-${i}.png`);
        }
        this.load.setPath("./assets/");
        this.load.image("Soldier", "Soldier.png");
        this.load.tilemapTiledJSON("level", "tilemap.json");
        this.load.spritesheet("tileset", "monochrome_tilemap.png", { frameWidth: 16, frameHeight: 16 });
        this.load.audio("jump", "jump.wav");
        this.load.audio("dash", "dash.mp3");
        this.load.audio("slash", "slash.mp3");
        this.load.audio("hit","hit.wav");
        this.load.audio("coin","coin.wav");
    }
    init() {
        // variables and settings
        this.SPEED = 200;
        //this.DRAG = 700;    // DRAG < ACCELERATION = icy slide
        this.physics.world.gravity.y = 750;
        this.JUMP_VELOCITY = -350;
        this.spawnPoint = null;
        this.canDash = true;
        this.canJump = true;
        this.coyoteTime = 100;
        this.dashDuration = 250;
        this.dashing = false;
        this.attacking = false;
    }

    create() {

        this.map = this.add.tilemap("level");
        this.tileset = this.map.addTilesetImage("tilemap", "tileset");
        // Create layers
        this.groundLayer = this.map.createLayer("Ground-n-Platforms", this.tileset, 0, 0);
        this.bounceLayer = this.map.createLayer("Bounce", this.tileset, 0, 0);
        this.groundLayer.setCollisionByProperty({
            collides: true
        });
        this.bounceLayer.setCollisionByProperty({
            collides: true
        });


        ///////////////////// spawn objects from tileset
        //spawn enemies and coins
        this.coins = this.map.createFromObjects("Objects", {
            name: "coin",
            key: "tileset",
            frame: 2

        });
        this.physics.world.enable(this.coins, Phaser.Physics.Arcade.STATIC_BODY);
        this.coinGroup = this.add.group(this.coins);

        this.enemy1 = this.map.createFromObjects("Objects", {
            name: "enemy1",
            key: "tileset",
            frame: 380,
        });
        //spawn point and exit
        this.spawnPoints = this.map.createFromObjects("Objects", {
            name: "spawn",
            key: "tileset",
            frame: 59
        });
        this.spawnPoint = this.map.findObject("Objects", obj => obj.name === "spawn");

        this.exit = this.map.createFromObjects("Objects", {
            name: "exit",
            key: "tileset",
            frame: 61
        });
        this.physics.world.enable(this.exit, Phaser.Physics.Arcade.STATIC_BODY);


        // enable dynamic physics bodies for enemies and disable gravity
        this.physics.world.enable(this.enemy1, Phaser.Physics.Arcade.DYNAMIC_BODY);
        this.enemy1.forEach(enemy => {
            enemy.body.setAllowGravity(false);
            enemy.body.setImmovable(true);
        });
        this.enemyGroup = this.add.group(this.enemy1);

        // add collider once (moved here to avoid creating it every frame)
        this.physics.add.collider(this.enemyGroup, this.groundLayer);


        //anims
        this.anims.create({
            key: 'attack',
            frames: [
                //{ key: 'Soldier-Attack01-1' },
                { key: 'Soldier-Attack01-2' },
                { key: 'Soldier-Attack01-3' },
                { key: 'Soldier-Attack01-4' },
                { key: 'Soldier-Attack01-5' }
            ],
            frameRate: 8,
            repeat: 0
        });

        this.anims.create({
            key: 'idle',
            frames: [
                { key: 'Soldier-Attack01-5' }
            ]
        });
        this.keyW = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W);
        this.keyA = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A);
        this.keyS = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S);
        this.keyD = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D);
        this.keySpace = this.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.SPACE);



        // set up player avatar
        my.sprite.player = this.physics.add.sprite(this.spawnPoint.x + 10, this.spawnPoint.y, "Soldier").setScale(SCALE);
        my.sprite.player.body.setSize(16, 16);
        this.physics.add.collider(my.sprite.player, this.groundLayer);
        cursors = this.input.keyboard.createCursorKeys();

        //camera follow player with lerp
        this.cameras.main.startFollow(my.sprite.player, true, 0.8, 0.8, -120, -50);
        this.cameras.main.setZoom(2.5);
        this.cameras.main.setDeadzone(200, 100);

        this.physics.world.drawDebug = false;
        this.input.keyboard.on('keydown-L', () => {
            this.physics.world.drawDebug = this.physics.world.drawDebug ? false : true
            this.physics.world.debugGraphic.clear()
        }, this);



    }

    update(time, delta) {
        // hitboxes: winning and losing 
        this.physics.add.overlap(my.sprite.player.body, this.enemyGroup, (hitbox, enemy) => {
            this.scene.restart();
        }, null, this);
        //winning
        this.physics.add.overlap(my.sprite.player.body, this.exit, (hitbox, exit) => {
            this.scene.start("WinScene");
        }, null, this);

        // enemy damage
        if (this.hitbox) {
            this.physics.add.overlap(this.hitbox, this.enemyGroup, (hitbox, enemy) => {
                enemy.destroy();
                this.sound.play("hit");
                if (my.sprite.player.angle > 0) {
                    my.sprite.player.body.setVelocityY(this.JUMP_VELOCITY / 1.5);
                }

            }, null, this);
        }
        // coin collection
        this.physics.add.overlap(my.sprite.player, this.coinGroup, (player, coin) => {
            coin.destroy();
            this.sound.play("coin");
        }, null, this);

        //death
        if (my.sprite.player.y > 800) {
            this.scene.restart();
        }

        my.sprite.player.on('animationcomplete-attack', () => {
            my.sprite.player.anims.play('idle');
            this.hitbox.destroy();
            this.attacking = false;
            my.sprite.player.angle = 0;

        }, this);

        //movement and attack
        if (this.attacking && this.hitbox) {
            this.hitbox.body.setVelocity(my.sprite.player.body.velocity.x + 0.01, my.sprite.player.body.velocity.y + 0.01);
            if (this.hitbox.body.y < my.sprite.player.body.y - 50 && my.sprite.player.angle >= 0) {
                this.hitbox.body.y = my.sprite.player.body.y;
            }
        }
        if (!this.dashing) {
            my.sprite.player.alpha = 1.0;
            if (this.keyA.isDown) {
                my.sprite.player.body.setVelocityX(-this.SPEED);
                if (!this.attacking) {
                    my.sprite.player.setFlip(true, false);
                }
            } else if (this.keyD.isDown) {
                my.sprite.player.body.setVelocityX(this.SPEED);
                if (!this.attacking) {
                    my.sprite.player.resetFlip();
                }
            } else {
                my.sprite.player.body.setVelocityX(0);
                //my.sprite.player.anims.play('idle');
            }

            //attack input (inside no dashing)
            if (Phaser.Input.Keyboard.JustDown(cursors.right) && !this.attacking) {
                this.attacking = true;
                my.sprite.player.anims.play('attack');
                my.sprite.player.resetFlip();
                this.hitbox = this.physics.add.sprite(my.sprite.player.x + 20, my.sprite.player.y - 5, 'soldier').setScale(1, 0.5);
                this.hitbox.body.setAllowGravity(false);
                this.hitbox.alpha = 0;
                this.sound.play("slash");
            }
            if (Phaser.Input.Keyboard.JustDown(cursors.left) && !this.attacking) {
                this.attacking = true;
                my.sprite.player.anims.play('attack');
                my.sprite.player.setFlip(true, false);
                this.hitbox = this.physics.add.sprite(my.sprite.player.x - 20, my.sprite.player.y - 5, 'soldier').setScale(1, 0.5);
                this.hitbox.body.setAllowGravity(false);
                this.hitbox.alpha = 0;
                this.sound.play("slash");
            }
            if (Phaser.Input.Keyboard.JustDown(cursors.up) && !this.attacking) {
                this.attacking = true;
                my.sprite.player.anims.play('attack');
                my.sprite.player.angle = -90;
                my.sprite.player.resetFlip();
                this.hitbox = this.physics.add.sprite(my.sprite.player.x, my.sprite.player.y - 15, 'soldier').setScale(0.5, 1);
                this.hitbox.body.setAllowGravity(false);
                this.hitbox.alpha = 0;
                this.sound.play("slash");
            }
            if (Phaser.Input.Keyboard.JustDown(cursors.down) && !this.attacking) {
                this.attacking = true;
                my.sprite.player.anims.play('attack');
                my.sprite.player.angle = 90;
                my.sprite.player.resetFlip();
                this.hitbox = this.physics.add.sprite(my.sprite.player.x, my.sprite.player.y + 15, 'soldier').setScale(0.5, 1);
                this.hitbox.body.setAllowGravity(false);
                this.hitbox.alpha = 0;
                this.sound.play("slash");
            }
            if (this.hitbox) {
                this.physics.add.collider(this.hitbox, this.groundLayer, (hitbox, tile) => {
                    // bouncing

                    if (my.sprite.player.angle > 0) {

                        my.sprite.player.body.setVelocityY(this.JUMP_VELOCITY / 1.5);
                        this.canDash = true;
                    }

                }, null, this);
                this.physics.add.collider(this.hitbox, this.bounceLayer, (hitbox, tile) => {
                    // bouncing

                    if (my.sprite.player.angle > 0) {
                        //my.sprite.player.body.setAccelerationY(0);
                        my.sprite.player.body.setVelocityY(this.JUMP_VELOCITY);
                        this.canDash = true;
                    }

                }, null, this);
            }
        } else {
            this.dashDuration -= this.game.loop.delta;
            my.sprite.player.body.setVelocityY(0);
            my.sprite.player.setAlpha(0.5); // make player semi-transparent while dashing

            if (this.dashDuration <= 0 || (!this.keyA.isDown && !this.keyD.isDown)) {
                this.dashing = false;
                this.dashDuration = 200;
            }
        }
        //ground check for coyote time and dash logic
        if (!my.sprite.player.body.blocked.down) {
            if (this.coyoteTime > 0) {
                this.coyoteTime -= this.game.loop.delta;
            } else {
                this.canJump = false;
            }
        } else {
            this.canDash = true;
            this.canJump = true;
            this.coyoteTime = 100;
        }
        //jump and dash input
        if (Phaser.Input.Keyboard.JustDown(this.keyW) || Phaser.Input.Keyboard.JustDown(this.keySpace)) {
            //coyote time
            if (this.canJump) {
                my.sprite.player.body.setVelocityY(this.JUMP_VELOCITY);
                this.sound.play("jump");
            } else {
                //dash
                if (!this.dashing && !this.attacking && this.canDash) {
                    if (my.sprite.player.flipX) {
                        my.sprite.player.body.setVelocityX(-this.SPEED * 2);
                        //my.sprite.player.anims.play('dash');
                    } else {
                        my.sprite.player.body.setVelocityX(this.SPEED * 2);
                        //my.sprite.player.anims.play('dash');
                    }
                    this.sound.play("dash");
                    this.dashing = true;
                    this.canDash = false;
                }
            }
        }
        ////////enemies
        // compute scaled tile size for reliable edge checks
        const tileSizeX = this.map.tileWidth * this.groundLayer.scaleX;
        const tileSizeY = this.map.tileHeight * this.groundLayer.scaleY;

        this.enemyGroup.children.iterate((enemy) => {
            // check the tile ahead below the enemy; if missing, flip direction
            const aheadX = enemy.flipX ? enemy.x - tileSizeX : enemy.x + tileSizeX;
            const checkY = enemy.y + tileSizeY;
            const tileAhead = this.groundLayer.getTileAtWorldXY(aheadX, checkY);
            if (!tileAhead) {
                enemy.setFlip(!enemy.flipX, false);
            }
            // set velocity based on flip (facing left -> negative)
            enemy.body.setVelocityX(enemy.flipX ? -50 : 50);

        });

    }
}