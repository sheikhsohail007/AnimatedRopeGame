  // ✅ VECTOR CLASS
        class Vector {
            constructor(x, y) {
                this.x = x || 0;
                this.y = y || 0;
            }
            
            static add(v1, v2) {
                return new Vector(v1.x + v2.x, v1.y + v2.y);
            }
            
            static sub(v1, v2) {
                return new Vector(v1.x - v2.x, v1.y - v2.y);
            }
            
            add(x, y) {
                if (arguments.length === 1) {
                    this.x += x.x;
                    this.y += x.y;
                } else if (arguments.length === 2) {
                    this.x += x;
                    this.y += y;
                }
                return this;
            }
            
            sub(x, y) {
                if (arguments.length === 1) {
                    this.x -= x.x;
                    this.y -= x.y;
                } else if (arguments.length === 2) {
                    this.x -= x;
                    this.y -= y;
                }
                return this;
            }
            
            mult(v) {
                if (typeof v === 'number') {
                    this.x *= v;
                    this.y *= v;
                } else {
                    this.x *= v.x;
                    this.y *= v.y;
                }
                return this;
            }
            
            setXY(x, y) {
                this.x = x;
                this.y = y;
                return this;
            }
            
            dist(v) {
                const dx = this.x - v.x;
                const dy = this.y - v.y;
                return Math.sqrt(dx * dx + dy * dy);
            }

            mag() {
                return Math.sqrt(this.x * this.x + this.y * this.y);
            }
        }

        // ✅ MOUSE CLASS
        class Mouse {
            constructor(canvas) {
                this.pos = new Vector(-1000, -1000);
                this.radius = 40;

                canvas.onmousemove = e => this.pos.setXY(e.clientX, e.clientY);
                canvas.ontouchmove = e => this.pos.setXY(e.touches[0].clientX, e.touches[0].clientY);
                canvas.ontouchcancel = () => this.pos.setXY(-1000, -1000);
                canvas.ontouchend = () => this.pos.setXY(-1000, -1000);
            }
        }

        // ✅ FIXED DOT CLASS - Better Collision Detection
        class Dot {
            constructor(x, y) {
                this.pos = new Vector(x, y);
                this.oldPos = new Vector(x, y);

                this.friction = 0.97;
                this.gravity = new Vector(0, 0.6);
                this.mass = 1;
                this.pinned = false;

                this.lightImg = document.querySelector('#light-img');
                this.lightSize = 15;

                // Color properties
                this.hue = Math.random() * 360;
                this.colorSpeed = Math.random() * 2 + 1;

                // ✅ IMPROVED COLLISION DETECTION PROPERTIES
                this.radius = 4;
                this.lastCollisionTime = 0;
                this.collisionCooldown = 300; // Increased cooldown
                this.lastPosition = new Vector(x, y);
                this.velocity = new Vector(0, 0);
            }

            update(mouse, allDots) {
                if (this.pinned) return;
                
                // ✅ TRACK VELOCITY FOR BETTER COLLISION DETECTION
                this.velocity = Vector.sub(this.pos, this.oldPos);
                this.lastPosition.setXY(this.oldPos.x, this.oldPos.y);
                
                let vel = Vector.sub(this.pos, this.oldPos);
                this.oldPos.setXY(this.pos.x, this.pos.y);
                
                vel.mult(this.friction);
                vel.add(this.gravity);

                // Mouse interaction
                let { x: dx, y: dy } = Vector.sub(mouse.pos, this.pos);
                const dist = Math.sqrt(dx * dx + dy * dy);

                if (dist > 0) {
                    const direction = new Vector(dx / dist, dy / dist);
                    const force = Math.max((mouse.radius - dist) / mouse.radius, 0);
                    
                    if (force > 0.6) {
                        this.pos.setXY(mouse.pos.x, mouse.pos.y);
                    } else {
                        this.pos.add(vel);
                        this.pos.add(direction.mult(force));
                    }
                } else {
                    this.pos.add(vel);
                }

                // ✅ IMPROVED COLLISION DETECTION - Only check non-connected dots
                if (allDots) {
                    this.checkCollisions(allDots);
                }

                // Color animation
                this.hue += this.colorSpeed;
                if (this.hue >= 360) this.hue = 0;
            }

            // ✅ MUCH BETTER COLLISION DETECTION
            checkCollisions(allDots) {
                const currentTime = Date.now();
                if (currentTime - this.lastCollisionTime < this.collisionCooldown) return;

                allDots.forEach(otherDot => {
                    if (otherDot === this) return;
                    
                    // ✅ CHECK IF DOTS ARE FROM SAME ROPE (Skip connected dots)
                    if (this.isConnectedTo && this.isConnectedTo(otherDot)) return;
                    
                    const distance = this.pos.dist(otherDot.pos);
                    const minDistance = this.radius + otherDot.radius + 2; // Reduced buffer
                    
                    if (distance < minDistance) {
                        // ✅ CHECK VELOCITY - Only trigger on actual impact, not static contact
                        const thisSpeed = this.velocity.mag();
                        const otherSpeed = otherDot.velocity.mag();
                        const minImpactSpeed = 1.5; // Minimum speed for collision sound
                        
                        if (thisSpeed > minImpactSpeed || otherSpeed > minImpactSpeed) {
                            const intensity = Math.min(1, (thisSpeed + otherSpeed) / 10);
                            
                            // Play collision sound
                            if (window.app && app.soundEnabled && app.soundManager.enabled) {
                                app.soundManager.playCollisionSound(intensity, this.pos.y);
                            }
                            
                            this.lastCollisionTime = currentTime;
                            otherDot.lastCollisionTime = currentTime; // Prevent double triggering
                            
                            // Visual collision effect
                            if (window.app && app.particlesEnabled) {
                                const midX = (this.pos.x + otherDot.pos.x) / 2;
                                const midY = (this.pos.y + otherDot.pos.y) / 2;
                                app.particleTrail.addCollisionBurst(midX, midY, intensity);
                            }
                        }
                    }
                });
            }

            drawLight(ctx) {
                if (this.lightImg && this.lightImg.complete) {
                    ctx.drawImage(
                        this.lightImg,
                        this.pos.x - this.lightSize / 2, 
                        this.pos.y - this.lightSize / 2, 
                        this.lightSize, 
                        this.lightSize
                    );
                }
            }

            draw(ctx) {
                if (window.app && app.colorMode) {
                    ctx.fillStyle = `hsl(${this.hue}, 70%, 60%)`;
                    ctx.shadowColor = `hsl(${this.hue}, 70%, 60%)`;
                    ctx.shadowBlur = 5;
                } else {
                    ctx.fillStyle = '#aaa';
                    ctx.shadowBlur = 0;
                }
                
                ctx.fillRect(this.pos.x - this.mass, this.pos.y - this.mass, this.mass * 2, this.mass * 2);
                ctx.shadowBlur = 0;
            }
        }

        // ✅ STICK CLASS - Reduced Tension Sensitivity  
        class Stick {
            constructor(p1, p2) {
                this.startPoint = p1;
                this.endPoint = p2;
                this.length = this.startPoint.pos.dist(this.endPoint.pos);
                this.tension = 0.3;
                this.lastTensionSound = 0;
                this.maxTensionRecorded = 0;
                
                // ✅ MARK CONNECTED DOTS
                p1.isConnectedTo = p1.isConnectedTo || function(other) {
                    return other === this.endPoint || other === this.startPoint;
                }.bind(this);
                p2.isConnectedTo = p2.isConnectedTo || function(other) {
                    return other === this.endPoint || other === this.startPoint;
                }.bind(this);
            }

            update() {
                const dx = this.endPoint.pos.x - this.startPoint.pos.x;
                const dy = this.endPoint.pos.y - this.startPoint.pos.y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist > 0) {
                    const diff = (dist - this.length) / dist;
                    const tensionLevel = Math.abs(diff);
                    
                    // ✅ REDUCED TENSION SOUND SENSITIVITY
                    if (tensionLevel > 0.3 && window.app && app.soundEnabled && app.soundManager.enabled) { // Increased threshold
                        const currentTime = Date.now();
                        if (currentTime - this.lastTensionSound > 500 && tensionLevel > this.maxTensionRecorded) { // Increased cooldown
                            app.soundManager.playTensionSound(tensionLevel, this.startPoint.pos.y);
                            this.lastTensionSound = currentTime;
                            this.maxTensionRecorded = tensionLevel;
                        }
                    }
                    
                    if (tensionLevel < 0.1) {
                        this.maxTensionRecorded *= 0.9;
                    }
                    
                    const offsetX = diff * dx * this.tension;
                    const offsetY = diff * dy * this.tension;
                    const m = this.startPoint.mass + this.endPoint.mass;
                    const m1 = this.endPoint.mass / m;
                    const m2 = this.startPoint.mass / m;

                    if (!this.startPoint.pinned) {
                        this.startPoint.pos.x += offsetX * m1;
                        this.startPoint.pos.y += offsetY * m1;
                    }
                    if (!this.endPoint.pinned) {
                        this.endPoint.pos.x -= offsetX * m2;
                        this.endPoint.pos.y -= offsetY * m2;
                    }
                }
            }

            draw(ctx) {
                ctx.beginPath();
                ctx.strokeStyle = window.app && app.colorMode ? '#666' : '#999';
                ctx.lineWidth = 1;
                ctx.moveTo(this.startPoint.pos.x, this.startPoint.pos.y);
                ctx.lineTo(this.endPoint.pos.x, this.endPoint.pos.y);
                ctx.stroke();
                ctx.closePath();
            }
        }

        // ✅ ROPE CLASS
        class Rope {
            constructor(config) {
                this.x = config.x;
                this.y = config.y;
                this.segments = config.segments || 10;
                this.gap = config.gap || 15;
                this.dots = [];
                this.sticks = [];
                this.iterations = 10;
                this.create();
            }

            pin(index) {
                if (this.dots[index]) {
                    this.dots[index].pinned = true;
                }
            }

            create() {
                for (let i = 0; i < this.segments; i++) {
                    this.dots.push(new Dot(this.x, this.y + i * this.gap));
                }
                for (let i = 0; i < this.segments - 1; i++) {
                    this.sticks.push(new Stick(this.dots[i], this.dots[i + 1]));
                }
            }
            
            update(mouse, allDots) {
                this.dots.forEach(dot => dot.update(mouse, allDots));
                for (let i = 0; i < this.iterations; i++) {
                    this.sticks.forEach(stick => stick.update());
                }
            }

            draw(ctx) {
                this.sticks.forEach(stick => stick.draw(ctx));
                this.dots.forEach(dot => dot.draw(ctx));
                if (this.dots.length > 0) {
                    this.dots[this.dots.length - 1].drawLight(ctx);
                }
            }
        }

        // ✅ FIXED PARTICLE TRAIL CLASS - Controlled Spawning
        class ParticleTrail {
            constructor() {
                this.particles = [];
                this.maxParticles = 150; // Reduced limit
            }
            
            addParticle(x, y, color) {
                // ✅ PREVENT PARTICLE OVERFLOW
                if (this.particles.length >= this.maxParticles) {
                    this.particles.shift(); // Remove oldest particle
                }
                
                this.particles.push({
                    x: x + (Math.random() - 0.5) * 8,
                    y: y + (Math.random() - 0.5) * 8,
                    vx: (Math.random() - 0.5) * 2,
                    vy: (Math.random() - 0.5) * 2,
                    life: 1.0,
                    color: color,
                    size: Math.random() * 2 + 1,
                    type: 'normal'
                });
            }

            addCollisionBurst(x, y, intensity) {
                const burstCount = Math.floor(intensity * 6) + 2; // Reduced burst size
                
                for (let i = 0; i < burstCount; i++) {
                    if (this.particles.length >= this.maxParticles) break; // Prevent overflow
                    
                    this.particles.push({
                        x: x + (Math.random() - 0.5) * 15,
                        y: y + (Math.random() - 0.5) * 15,
                        vx: (Math.random() - 0.5) * 6,
                        vy: (Math.random() - 0.5) * 6,
                        life: 1.0,
                        color: `hsl(${Math.random() * 60 + 30}, 100%, 60%)`,
                        size: Math.random() * 3 + 1,
                        type: 'burst'
                    });
                }
            }
            
            update() {
                // ✅ EFFICIENT PARTICLE CLEANUP
                for (let i = this.particles.length - 1; i >= 0; i--) {
                    const particle = this.particles[i];
                    particle.x += particle.vx;
                    particle.y += particle.vy;
                    particle.life -= particle.type === 'burst' ? 0.04 : 0.015;
                    particle.size *= 0.99;
                    
                    if (particle.life <= 0 || particle.size < 0.5) {
                        this.particles.splice(i, 1);
                    }
                }
            }
            
            draw(ctx) {
                this.particles.forEach(particle => {
                    ctx.save();
                    ctx.globalAlpha = particle.life;
                    ctx.fillStyle = particle.color;
                   
                    if (particle.type === 'burst') {
                        ctx.shadowColor = particle.color;
                        ctx.shadowBlur = 3;
                    }
                    
                    ctx.beginPath();
                    ctx.arc(particle.x, particle.y, particle.size, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                });
            }
        }

        // ✅ BACKGROUND EFFECTS CLASS
        class BackgroundEffects {
            constructor(canvas) {
                this.canvas = canvas;
                this.stars = [];
                this.time = 0;
                this.createStars();
            }
            
            createStars() {
                for (let i = 0; i < 50; i++) {
                    this.stars.push({
                        x: Math.random() * window.innerWidth,
                        y: Math.random() * window.innerHeight,
                        size: Math.random() * 2,
                        twinkle: Math.random() * Math.PI * 2,
                        speed: Math.random() * 0.02 + 0.01
                    });
                }
            }
            
            update() {
                this.time += 0.016;
                this.stars.forEach(star => {
                    star.twinkle += star.speed;
                });
            }
            
            draw(ctx) {
                this.stars.forEach(star => {
                    const alpha = (Math.sin(star.twinkle) + 1) * 0.3;
                    ctx.save();
                    ctx.globalAlpha = alpha;
                    ctx.fillStyle = '#fff';
                    ctx.beginPath();
                    ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                });
            }
        }

        // ✅ INTERACTIVE ELEMENTS CLASS
        class InteractiveElements {
            constructor() {
                this.collectibles = [];
                this.score = 0;
                this.updateScoreDisplay();
            }
            
            addCollectible(x, y) {
                this.collectibles.push({
                    x: x,
                    y: y,
                    size: 8,
                    rotation: 0,
                    collected: false,
                    color: `hsl(${Math.random() * 360}, 70%, 60%)`
                });
            }
            
            checkCollisions(ropes) {
                ropes.forEach(rope => {
                    const endDot = rope.dots[rope.dots.length - 1];
                    
                    this.collectibles.forEach((collectible, index) => {
                        if (!collectible.collected) {
                            const dist = Math.sqrt(
                                (endDot.pos.x - collectible.x) ** 2 + 
                                (endDot.pos.y - collectible.y) ** 2
                            );
                            
                            if (dist < collectible.size + 10) {
                                collectible.collected = true;
                                this.score += 10;
                                this.updateScoreDisplay();

                                if (window.app && app.soundEnabled && app.soundManager.enabled) {
                                    app.soundManager.playCollectSound();
                                }
                                
                                setTimeout(() => {
                                    this.collectibles.splice(index, 1);
                                }, 100);
                            }
                        }
                    });
                });
            }
            
            update() {
                this.collectibles.forEach(collectible => {
                    collectible.rotation += 0.05;
                });
                
                if (Math.random() < 0.003) { // Reduced spawn rate
                    this.addCollectible(
                        Math.random() * window.innerWidth,
                        Math.random() * window.innerHeight * 0.7
                    );
                }
            }

            updateScoreDisplay() {
                const scoreElement = document.getElementById('scoreDisplay');
                if (scoreElement) {
                    scoreElement.textContent = `Score: ${this.score}`;
                }
            }
            
            draw(ctx) {
                this.collectibles.forEach(collectible => {
                    if (!collectible.collected) {
                        ctx.save();
                        ctx.translate(collectible.x, collectible.y);
                        ctx.rotate(collectible.rotation);
                        ctx.fillStyle = collectible.color;
                        ctx.beginPath();
                        ctx.arc(0, 0, collectible.size, 0, Math.PI * 2);
                        ctx.fill();
                        ctx.restore();
                    }
                });
            }
        }

        // ✅ IMPROVED SOUND MANAGER
        class SoundManager {
            constructor() {
                this.audioContext = null;
                this.enabled = false;
                this.masterVolume = 0.2; // Reduced volume
                this.soundCount = 0;
                this.maxSoundsPerSecond = 5; // Reduced sound limit
                this.lastSecond = 0;
            }
            
            init() {
                try {
                    this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
                    this.enabled = true;
                    console.log('🔊 Audio System Initialized');
                    this.updateUI();
                } catch (e) {
                    console.log('❌ Audio not supported');
                    this.enabled = false;
                    this.updateUI();
                }
            }

            updateUI() {
                const soundBtn = document.getElementById('soundBtn');
                const soundIndicator = document.getElementById('soundIndicator');
                
                if (soundBtn && soundIndicator) {
                    if (this.enabled) {
                        soundBtn.textContent = '🔊 Sound ON';
                        soundBtn.classList.add('active');
                        soundIndicator.textContent = '🔊 Collision sounds active';
                    } else {
                        soundBtn.textContent = '🔊 Sound OFF';
                        soundBtn.classList.remove('active');
                        soundIndicator.textContent = '🔇 Sound disabled';
                    }
                }
            }
            
            playCollisionSound(intensity, yPosition) {
                if (!this.canPlaySound()) return;
                
                const pitchBase = 600 + (window.innerHeight - yPosition) * 0.3;
                const frequency = pitchBase + (intensity * 150);
                const waveType = intensity > 0.7 ? 'triangle' : 'sine';
                
                this.playTone(frequency, 0.1, waveType, intensity * this.masterVolume);
            }

            playTensionSound(tensionLevel, yPosition) {
                if (!this.canPlaySound()) return;
                
                const frequency = 120 + tensionLevel * 80 + (window.innerHeight - yPosition) * 0.1;
                this.playTone(frequency, 0.05, 'sawtooth', tensionLevel * this.masterVolume * 0.3);
            }

            playCollectSound() {
                if (!this.canPlaySound()) return;
                
                const frequencies = [523, 659, 784];
                frequencies.forEach((freq, index) => {
                    setTimeout(() => {
                        this.playTone(freq, 0.08, 'sine', this.masterVolume * 0.5);
                    }, index * 40);
                });
            }

            canPlaySound() {
                const currentSecond = Math.floor(Date.now() / 1000);
                if (currentSecond !== this.lastSecond) {
                    this.soundCount = 0;
                    this.lastSecond = currentSecond;
                }
                
                if (this.soundCount >= this.maxSoundsPerSecond) return false;
                this.soundCount++;
                return this.enabled && this.audioContext;
            }
            
            playTone(frequency, duration = 0.1, waveType = 'sine', volume = 0.1) {
                if (!this.enabled || !this.audioContext) return;
                
                try {
                    const oscillator = this.audioContext.createOscillator();
                    const gainNode = this.audioContext.createGain();
                    
                    oscillator.connect(gainNode);
                    gainNode.connect(this.audioContext.destination);
                    
                    oscillator.frequency.setValueAtTime(frequency, this.audioContext.currentTime);
                    oscillator.type = waveType;
                    
                    gainNode.gain.setValueAtTime(volume, this.audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioContext.currentTime + duration);
                    
                    oscillator.start(this.audioContext.currentTime);
                    oscillator.stop(this.audioContext.currentTime + duration);
                } catch (e) {
                    console.log('Sound playback error:', e);
                }
            }
        }

        // ✅ ENHANCED APP CLASS
        class EnhancedApp {
            constructor() {
                this.canvas = document.querySelector('canvas');
                this.ctx = this.canvas.getContext('2d');
                
                this.mouse = new Mouse(this.canvas);
                this.ropes = [];
                this.allDots = [];
                
                // Enhanced features
                this.particleTrail = new ParticleTrail();
                this.backgroundEffects = new BackgroundEffects(this.canvas);
                this.interactiveElements = new InteractiveElements();
                this.soundManager = new SoundManager();
                
                // Settings
                this.colorMode = false;
                this.particlesEnabled = true;
                this.soundEnabled = false;
                
                this.resize();
                window.addEventListener('resize', () => this.resize());
                
                this.createRopes();
                this.render();
            }

            createRopes() {
                this.ropes = [];
                this.allDots = [];
                
                const TOTAL = Math.floor(window.innerWidth * 0.06);
                
                for (let i = 0; i < TOTAL + 1; i++) {
                    const x = randomNumBetween(window.innerWidth * 0.3, window.innerWidth * 0.7);
                    const y = 0;
                    const gap = randomNumBetween(window.innerHeight * 0.05, window.innerHeight * 0.08);
                    const segments = 10;
                    const rope = new Rope({ x, y, gap, segments });
                    rope.pin(0);
                    this.ropes.push(rope);
                    
                    // Add all dots to collision detection array
                    this.allDots.push(...rope.dots);
                }
            }

            resize() {
                this.canvas.width = window.innerWidth;
                this.canvas.height = window.innerHeight;
                this.createRopes();
            }

            toggleColorMode() {
                this.colorMode = !this.colorMode;
                console.log('🌈 Color mode:', this.colorMode);
            }

            toggleParticles() {
                this.particlesEnabled = !this.particlesEnabled;
                console.log('✨ Particles:', this.particlesEnabled);
            }

            toggleSound() {
                this.soundEnabled = !this.soundEnabled;
                if (this.soundEnabled && !this.soundManager.enabled) {
                    this.soundManager.init();
                } else {
                    this.soundManager.updateUI();
                }
                console.log('🔊 Sound:', this.soundEnabled);
            }

            resetGame() {
                this.interactiveElements = new InteractiveElements();
                this.createRopes();
                console.log('🎮 Game reset');
            }

            render() {
                const frame = () => {
                    requestAnimationFrame(frame);
                    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

                    // Draw background effects
                    this.backgroundEffects.update();
                    this.backgroundEffects.draw(this.ctx);

                    // Update and draw ropes
                    this.ropes.forEach(rope => {
                        rope.update(this.mouse, this.allDots);
                        
                        // ✅ CONTROLLED PARTICLE SPAWNING - Much less frequent
                        if (this.particlesEnabled && Math.random() < 0.02) { // Only 2% chance per frame
                            const endDot = rope.dots[rope.dots.length - 1];
                            const color = this.colorMode ? 
                                `hsl(${endDot.hue || 0}, 70%, 60%)` : '#fff';
                            this.particleTrail.addParticle(endDot.pos.x, endDot.pos.y, color);
                        }
                        
                        rope.draw(this.ctx);
                    });

                    // Update and draw effects
                    if (this.particlesEnabled) {
                        this.particleTrail.update();
                        this.particleTrail.draw(this.ctx);
                    }

                    this.interactiveElements.update();
                    this.interactiveElements.checkCollisions(this.ropes);
                    this.interactiveElements.draw(this.ctx);
                };
                requestAnimationFrame(frame);
            }
        }

        // ✅ UTILITY FUNCTION
        function randomNumBetween(min, max) {
            return Math.random() * (max - min) + min;
        }

        // ✅ GLOBAL FUNCTIONS FOR BUTTONS
        function toggleColorMode() {
            if (window.app) {
                app.toggleColorMode();
            }
        }

        function toggleParticles() {
            if (window.app) {
                app.toggleParticles();
            }
        }

        function toggleSound() {
            if (window.app) {
                app.toggleSound();
            }
        }

        function resetGame() {
            if (window.app) {
                app.resetGame();
            }
        }

        // ✅ INITIALIZE APP
        window.addEventListener('load', () => {
            window.app = new EnhancedApp();
            console.log('🎮 Fixed Rope Physics Started!');
        });