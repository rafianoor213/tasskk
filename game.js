/**
 * NEON SNAKE - Retro Modern Arcade
 * Sound Synthesis, Grid Physics, Particle Systems, Custom Themes, Leveling & Touch D-pad
 */

// --- SOUND SYNTHESIS SYSTEM (Web Audio API) ---
class SoundEffects {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.isInitialized = false;
  }

  init() {
    if (this.isInitialized) return;
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
      this.isInitialized = true;
    } catch (e) {
      console.warn("Web Audio API not supported on this browser", e);
    }
  }

  playEat(isGold = false) {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    if (isGold) {
      // Golden double beep
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, this.ctx.currentTime); // C5
      osc.frequency.setValueAtTime(783.99, this.ctx.currentTime + 0.07); // G5
      gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.2);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.2);
    } else {
      // Classic quick arcade sound
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(330, this.ctx.currentTime); // E4
      osc.frequency.exponentialRampToValueAtTime(660, this.ctx.currentTime + 0.08);
      gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.08);
      osc.start();
      osc.stop(this.ctx.currentTime + 0.08);
    }
  }

  playClick() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(440, this.ctx.currentTime);
    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.05);
    osc.start();
    osc.stop(this.ctx.currentTime + 0.05);
  }

  playGameOver() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, this.ctx.currentTime);
    osc.frequency.linearRampToValueAtTime(60, this.ctx.currentTime + 0.5);

    gain.gain.setValueAtTime(0.2, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.5);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.5);
  }

  playStart() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    // Energetic rising major arpeggio
    const notes = [261.63, 329.63, 392.00, 523.25]; // C4, E4, G4, C5
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + idx * 0.07);
      gain.gain.setValueAtTime(0.1, now + idx * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.07 + 0.12);
      osc.start(now + idx * 0.07);
      osc.stop(now + idx * 0.07 + 0.15);
    });
  }

  playLevelUp() {
    if (this.muted) return;
    this.init();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + idx * 0.06);
      gain.gain.setValueAtTime(0.12, now + idx * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.06 + 0.1);
      osc.start(now + idx * 0.06);
      osc.stop(now + idx * 0.06 + 0.12);
    });
  }
}

// --- PARTICLE EXPLOSION SYSTEM ---
class Particle {
  constructor(x, y, color) {
    this.x = x;
    this.y = y;
    this.color = color;
    this.size = Math.random() * 4 + 2;
    const angle = Math.random() * Math.PI * 2;
    const speed = Math.random() * 4 + 1.5;
    this.vx = Math.cos(angle) * speed;
    this.vy = Math.sin(angle) * speed;
    this.alpha = 1;
    this.decay = Math.random() * 0.03 + 0.015;
  }

  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.alpha -= this.decay;
    this.size *= 0.96;
  }

  draw(ctx) {
    ctx.save();
    ctx.globalAlpha = this.alpha;
    ctx.fillStyle = this.color;
    ctx.shadowBlur = 8;
    ctx.shadowColor = this.color;
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// --- GAME LOGIC & ENGINE ---
class Game {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.ctx = this.canvas.getContext('2d');
    
    // Polyfill roundRect for browser compatibility
    if (typeof this.ctx.roundRect !== 'function') {
      this.ctx.roundRect = function(x, y, w, h, r) {
        this.rect(x, y, w, h);
        return this;
      };
    }
    
    // Core game components
    this.sounds = new SoundEffects();
    this.particles = [];
    
    // Grid settings (20x20 cells)
    this.gridCount = 20;
    this.cellSize = this.canvas.width / this.gridCount;
    
    // State machine
    this.states = { START: 0, PLAYING: 1, PAUSED: 2, GAMEOVER: 3 };
    this.currentState = this.states.START;
    
    // Game variables
    this.snake = [];
    this.direction = { x: 0, y: 0 };
    this.nextDirection = { x: 0, y: 0 };
    this.food = null;
    this.isGoldFood = false;
    this.score = 0;
    this.highScore = parseInt(localStorage.getItem('neon_snake_highscore')) || 0;
    this.level = 1;
    this.foodEaten = 0;
    this.obstacles = [];
    this.speed = 100; // Physics tick rate (ms)
    this.lastPhysicsTick = 0;
    
    // Text banners to render on canvas
    this.banners = []; 

    // Theme Configs
    this.themes = {
      'neon-green': { body: '#39ff14', head: '#39ff14', glow: 'rgba(57, 255, 20, 0.6)' },
      'electric-blue': { body: '#00e5ff', head: '#00e5ff', glow: 'rgba(0, 229, 255, 0.6)' },
      'sunset-orange': { body: '#ff5e00', head: '#ff5e00', glow: 'rgba(255, 94, 0, 0.6)' },
      'hot-pink': { body: '#ff007f', head: '#ff007f', glow: 'rgba(255, 0, 127, 0.6)' },
      'rainbow': { rainbow: true }
    };
    this.currentThemeName = 'neon-green';
    
    // Touch swipe variables
    this.touchStartX = 0;
    this.touchStartY = 0;
    
    this.initDOM();
    this.bindEvents();
    
    // Reset values in UI
    this.updateUI();
    
    // Start continuous drawing loop
    requestAnimationFrame((t) => this.gameLoop(t));
  }

  initDOM() {
    this.startOverlay = document.getElementById('start-overlay');
    this.pauseOverlay = document.getElementById('pause-overlay');
    this.gameoverOverlay = document.getElementById('gameover-overlay');
    
    this.scoreVal = document.getElementById('score-val');
    this.highScoreVal = document.getElementById('high-score-val');
    this.levelVal = document.getElementById('level-val');
    
    this.startBtn = document.getElementById('start-btn');
    this.resumeBtn = document.getElementById('resume-btn');
    this.restartBtn = document.getElementById('restart-btn');
    
    this.muteBtn = document.getElementById('mute-btn');
    this.soundOnIcon = document.getElementById('sound-on-icon');
    this.soundOffIcon = document.getElementById('sound-off-icon');
    
    this.gameModeSel = document.getElementById('game-mode');
    this.difficultySel = document.getElementById('difficulty');
  }

  bindEvents() {
    // Keyboard Controls
    window.addEventListener('keydown', (e) => this.handleKeyDown(e));
    
    // Buttons
    this.startBtn.addEventListener('click', () => { this.sounds.playClick(); this.startGame(); });
    this.resumeBtn.addEventListener('click', () => { this.sounds.playClick(); this.togglePause(); });
    this.restartBtn.addEventListener('click', () => { this.sounds.playClick(); this.startGame(); });
    
    // Sound toggle
    this.muteBtn.addEventListener('click', () => {
      this.sounds.muted = !this.sounds.muted;
      this.sounds.playClick();
      if (this.sounds.muted) {
        this.soundOnIcon.classList.add('hidden');
        this.soundOffIcon.classList.remove('hidden');
      } else {
        this.soundOnIcon.classList.remove('hidden');
        this.soundOffIcon.classList.add('hidden');
      }
    });

    // Theme selector
    const themeButtons = document.querySelectorAll('.theme-btn');
    themeButtons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        themeButtons.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        
        const theme = btn.getAttribute('data-theme');
        this.setTheme(theme);
        this.sounds.playClick();
      });
    });

    // Game configurations changes
    this.difficultySel.addEventListener('change', () => {
      this.sounds.playClick();
      if (this.currentState === this.states.START) {
        this.updateSpeedDifficulty();
      }
    });

    this.gameModeSel.addEventListener('change', () => {
      this.sounds.playClick();
      if (this.currentState === this.states.START) {
        this.generateObstacles();
      }
    });
    
    // Touch swipe inputs on canvas
    this.canvas.addEventListener('touchstart', (e) => {
      this.touchStartX = e.touches[0].clientX;
      this.touchStartY = e.touches[0].clientY;
    }, { passive: true });
    
    this.canvas.addEventListener('touchend', (e) => {
      const diffX = e.changedTouches[0].clientX - this.touchStartX;
      const diffY = e.changedTouches[0].clientY - this.touchStartY;
      const threshold = 35;
      
      if (Math.abs(diffX) > Math.abs(diffY)) {
        if (Math.abs(diffX) > threshold) {
          if (diffX > 0) this.setNextDirection({ x: 1, y: 0 });
          else this.setNextDirection({ x: -1, y: 0 });
        }
      } else {
        if (Math.abs(diffY) > threshold) {
          if (diffY > 0) this.setNextDirection({ x: 0, y: 1 });
          else this.setNextDirection({ x: 0, y: -1 });
        }
      }
    }, { passive: true });

    // Mobile Virtual Pad
    document.getElementById('pad-up').addEventListener('click', () => this.setNextDirection({ x: 0, y: -1 }));
    document.getElementById('pad-down').addEventListener('click', () => this.setNextDirection({ x: 0, y: 1 }));
    document.getElementById('pad-left').addEventListener('click', () => this.setNextDirection({ x: -1, y: 0 }));
    document.getElementById('pad-right').addEventListener('click', () => this.setNextDirection({ x: 1, y: 0 }));
  }

  setTheme(themeName) {
    document.body.className = '';
    document.body.classList.add(`theme-${themeName}`);
    this.currentThemeName = themeName;
  }

  updateSpeedDifficulty() {
    const diff = this.difficultySel.value;
    if (diff === 'easy') this.speed = 150;
    else if (diff === 'medium') this.speed = 100;
    else if (diff === 'hard') this.speed = 65;
  }

  handleKeyDown(e) {
    const key = e.key.toLowerCase();
    
    // Space bar toggles Pause
    if (e.key === ' ' || key === 'spacebar') {
      e.preventDefault();
      if (this.currentState === this.states.PLAYING || this.currentState === this.states.PAUSED) {
        this.togglePause();
      } else if (this.currentState === this.states.START) {
        this.startGame();
      } else if (this.currentState === this.states.GAMEOVER) {
        this.startGame();
      }
      return;
    }

    if (this.currentState !== this.states.PLAYING) return;
    
    // Movement steering
    if (key === 'arrowup' || key === 'w') {
      e.preventDefault();
      this.setNextDirection({ x: 0, y: -1 });
    } else if (key === 'arrowdown' || key === 's') {
      e.preventDefault();
      this.setNextDirection({ x: 0, y: 1 });
    } else if (key === 'arrowleft' || key === 'a') {
      e.preventDefault();
      this.setNextDirection({ x: -1, y: 0 });
    } else if (key === 'arrowright' || key === 'd') {
      e.preventDefault();
      this.setNextDirection({ x: 1, y: 0 });
    }
  }

  setNextDirection(dir) {
    // Disable going backward directly into ourselves
    if (dir.x !== 0 && this.direction.x !== 0) return;
    if (dir.y !== 0 && this.direction.y !== 0) return;
    
    this.nextDirection = dir;
    this.sounds.init(); // Initialize sound on first steer interaction if not done already
  }

  togglePause() {
    if (this.currentState === this.states.PLAYING) {
      this.currentState = this.states.PAUSED;
      this.pauseOverlay.classList.remove('hidden');
    } else if (this.currentState === this.states.PAUSED) {
      this.currentState = this.states.PLAYING;
      this.pauseOverlay.classList.add('hidden');
      this.lastPhysicsTick = performance.now();
    }
  }

  startGame() {
    // Clean states & reset panels
    this.startOverlay.classList.add('hidden');
    this.pauseOverlay.classList.add('hidden');
    this.gameoverOverlay.classList.add('hidden');
    document.getElementById('new-high-score').classList.add('hidden');
    
    this.score = 0;
    this.level = 1;
    this.foodEaten = 0;
    this.particles = [];
    this.banners = [];
    
    this.updateSpeedDifficulty();
    
    // Classic starting parameters
    this.snake = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 }
    ];
    this.direction = { x: 1, y: 0 };
    this.nextDirection = { x: 1, y: 0 };
    
    // Generate initial items
    this.generateObstacles();
    this.spawnFood();
    
    this.updateUI();
    
    // Switch state and play sound
    this.currentState = this.states.PLAYING;
    this.sounds.playStart();
    this.lastPhysicsTick = performance.now();
  }

  generateObstacles() {
    this.obstacles = [];
    const mode = this.gameModeSel.value;
    
    if (mode !== 'obstacles') return;
    
    // Procedural simple symmetric wall placements away from player spawn center
    // Let's make walls at standard grid spots
    const mapWalls = [
      // Top-Left corner L shape
      { x: 4, y: 4 }, { x: 5, y: 4 }, { x: 4, y: 5 },
      // Top-Right L shape
      { x: 15, y: 4 }, { x: 14, y: 4 }, { x: 15, y: 5 },
      // Bottom-Left L shape
      { x: 4, y: 15 }, { x: 5, y: 15 }, { x: 4, y: 14 },
      // Bottom-Right L shape
      { x: 15, y: 15 }, { x: 14, y: 15 }, { x: 15, y: 14 },
      // Central blocks
      { x: 10, y: 4 }, { x: 10, y: 16 }
    ];
    
    this.obstacles = mapWalls;
  }

  spawnFood() {
    let attempts = 0;
    let valid = false;
    let newX, newY;
    
    while (!valid && attempts < 200) {
      newX = Math.floor(Math.random() * this.gridCount);
      newY = Math.floor(Math.random() * this.gridCount);
      
      // Check collision with snake
      const onSnake = this.snake.some(segment => segment.x === newX && segment.y === newY);
      
      // Check collision with obstacles
      const onObstacle = this.obstacles.some(obs => obs.x === newX && obs.y === newY);
      
      // Keep food at least 1 unit away from bounds for better visuals
      const nearBounds = newX === 0 || newX === this.gridCount - 1 || newY === 0 || newY === this.gridCount - 1;
      
      if (!onSnake && !onObstacle) {
        valid = true;
      }
      attempts++;
    }
    
    this.food = { x: newX, y: newY };
    // 15% chance to spawn Golden Food
    this.isGoldFood = Math.random() < 0.15;
  }

  triggerLevelUp() {
    this.level++;
    this.sounds.playLevelUp();
    
    // Add glowing banner on center screen
    this.banners.push({
      text: `LEVEL ${this.level}`,
      sub: "SPEED INCREASED",
      alpha: 1.0,
      scale: 0.5,
      createdAt: performance.now(),
      duration: 1200 // ms
    });
    
    // Increase physical tick speed if not on Easy
    const diff = this.difficultySel.value;
    if (diff !== 'easy') {
      this.speed = Math.max(50, this.speed - 6);
    }
    
    // If obstacles mode, add a new block dynamically for challenge
    if (this.gameModeSel.value === 'obstacles') {
      this.addDynamicObstacle();
    }
  }

  addDynamicObstacle() {
    let valid = false;
    let newX, newY;
    while (!valid) {
      newX = Math.floor(Math.random() * (this.gridCount - 2)) + 1;
      newY = Math.floor(Math.random() * (this.gridCount - 2)) + 1;
      
      // Distance from snake head
      const distToHead = Math.abs(newX - this.snake[0].x) + Math.abs(newY - this.snake[0].y);
      const onSnake = this.snake.some(segment => segment.x === newX && segment.y === newY);
      const onObstacle = this.obstacles.some(obs => obs.x === newX && obs.y === newY);
      const onFood = this.food && this.food.x === newX && this.food.y === newY;
      
      if (!onSnake && !onObstacle && !onFood && distToHead > 4) {
        valid = true;
        this.obstacles.push({ x: newX, y: newY });
      }
    }
  }

  updatePhysics() {
    this.direction = this.nextDirection;
    
    // Calculate new head coordinates
    const head = this.snake[0];
    const newHead = {
      x: head.x + this.direction.x,
      y: head.y + this.direction.y
    };
    
    // Wall Collisions
    if (newHead.x < 0 || newHead.x >= this.gridCount || newHead.y < 0 || newHead.y >= this.gridCount) {
      this.gameOver();
      return;
    }
    
    // Obstacle Collision
    const hitObstacle = this.obstacles.some(obs => obs.x === newHead.x && obs.y === newHead.y);
    if (hitObstacle) {
      this.gameOver();
      return;
    }
    
    // Self Collision (exclude tail piece since it moves forward, unless we grow)
    const selfCollision = this.snake.slice(0, -1).some(seg => seg.x === newHead.x && seg.y === newHead.y);
    if (selfCollision) {
      this.gameOver();
      return;
    }
    
    // Add new head to start of body
    this.snake.unshift(newHead);
    
    // Check Food Collision
    if (newHead.x === this.food.x && newHead.y === this.food.y) {
      this.eatFood();
    } else {
      // Remove tail if didn't eat
      this.snake.pop();
    }
  }

  eatFood() {
    const isGold = this.isGoldFood;
    const pts = isGold ? 50 : 10;
    this.score += pts;
    this.foodEaten++;
    
    this.sounds.playEat(isGold);
    
    // Generate Particle Explosion
    const foodCenterPixelX = (this.food.x * this.cellSize) + (this.cellSize / 2);
    const foodCenterPixelY = (this.food.y * this.cellSize) + (this.cellSize / 2);
    const themeColor = this.getActiveThemeColor();
    const particleColor = isGold ? '#ffd700' : themeColor;
    
    for (let i = 0; i < 18; i++) {
      this.particles.push(new Particle(foodCenterPixelX, foodCenterPixelY, particleColor));
    }
    
    // "Speed Rush" mode specific physics
    if (this.gameModeSel.value === 'speedup') {
      this.speed = Math.max(45, this.speed - 3);
    }
    
    // Level progression
    if (this.foodEaten % 5 === 0) {
      this.triggerLevelUp();
    }
    
    this.spawnFood();
    this.updateUI();
  }

  gameOver() {
    this.currentState = this.states.GAMEOVER;
    this.sounds.playGameOver();
    
    // High Score check
    let newHigh = false;
    if (this.score > this.highScore) {
      this.highScore = this.score;
      localStorage.setItem('neon_snake_highscore', this.highScore);
      newHigh = true;
    }
    
    this.updateUI();
    
    // Set GameOver overlay texts
    document.getElementById('final-score').textContent = this.formatNumber(this.score);
    if (newHigh) {
      document.getElementById('new-high-score').classList.remove('hidden');
    }
    this.gameoverOverlay.classList.remove('hidden');
  }

  updateUI() {
    this.scoreVal.textContent = this.formatNumber(this.score);
    this.highScoreVal.textContent = this.formatNumber(this.highScore);
    this.levelVal.textContent = this.formatNumber(this.level, 2);
  }

  formatNumber(num, digits = 4) {
    return String(num).padStart(digits, '0');
  }

  getActiveThemeColor() {
    const theme = this.themes[this.currentThemeName];
    if (theme.rainbow) {
      // Dynamic shift based on time for particles
      const colors = ['#ff007f', '#00e5ff', '#39ff14', '#ff5e00'];
      const index = Math.floor(performance.now() / 300) % colors.length;
      return colors[index];
    }
    return theme.body;
  }

  // --- RENDERING PIPELINE (60 FPS Anim loop) ---
  gameLoop(timestamp) {
    if (this.currentState === this.states.PLAYING) {
      const elapsed = timestamp - this.lastPhysicsTick;
      if (elapsed >= this.speed) {
        this.updatePhysics();
        this.lastPhysicsTick = timestamp;
      }
    }
    
    // Draw calls
    this.draw();
    
    // Loop
    requestAnimationFrame((t) => this.gameLoop(t));
  }

  draw() {
    // Clear canvas frame
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    
    // 1. Draw subtle retro grid background
    this.drawGridPattern();
    
    // 2. Draw Obstacles
    if (this.obstacles.length > 0) {
      this.drawObstacles();
    }
    
    // 3. Draw Food (pulsing neon glow)
    if (this.food) {
      this.drawFood();
    }
    
    // 4. Draw Snake
    if (this.snake.length > 0) {
      this.drawSnake();
    }
    
    // 5. Update and Draw Particles
    this.particles = this.particles.filter(p => p.alpha > 0);
    this.particles.forEach(p => {
      p.update();
      p.draw(this.ctx);
    });
    
    // 6. Draw Canvas Level Up Banners
    this.drawBanners();
  }

  drawGridPattern() {
    this.ctx.strokeStyle = 'rgba(255, 255, 255, 0.025)';
    this.ctx.lineWidth = 1;
    
    for (let i = 0; i <= this.gridCount; i++) {
      // Vertical Lines
      this.ctx.beginPath();
      this.ctx.moveTo(i * this.cellSize, 0);
      this.ctx.lineTo(i * this.cellSize, this.canvas.height);
      this.ctx.stroke();
      
      // Horizontal Lines
      this.ctx.beginPath();
      this.ctx.moveTo(0, i * this.cellSize);
      this.ctx.lineTo(this.canvas.width, i * this.cellSize);
      this.ctx.stroke();
    }
  }

  drawObstacles() {
    this.ctx.save();
    this.ctx.shadowBlur = 10;
    this.ctx.shadowColor = 'rgba(100, 116, 139, 0.6)';
    this.ctx.fillStyle = '#2d3748';
    this.ctx.strokeStyle = '#64748b';
    this.ctx.lineWidth = 2;
    
    this.obstacles.forEach(obs => {
      const x = obs.x * this.cellSize;
      const y = obs.y * this.cellSize;
      const innerGap = 2;
      
      // Draw beveled stone block
      this.ctx.fillRect(x + innerGap, y + innerGap, this.cellSize - innerGap * 2, this.cellSize - innerGap * 2);
      this.ctx.strokeRect(x + innerGap, y + innerGap, this.cellSize - innerGap * 2, this.cellSize - innerGap * 2);
      
      // Draw interior structure
      this.ctx.fillStyle = '#1a202c';
      this.ctx.fillRect(x + this.cellSize/2 - 2, y + this.cellSize/2 - 2, 4, 4);
    });
    this.ctx.restore();
  }

  drawFood() {
    this.ctx.save();
    
    const x = this.food.x * this.cellSize;
    const y = this.food.y * this.cellSize;
    const center = this.cellSize / 2;
    
    // Oscillating pulse size
    const pulse = Math.sin(performance.now() / 150) * 1.8;
    const baseRadius = this.cellSize / 2.5;
    const radius = Math.max(2, baseRadius + pulse);
    
    if (this.isGoldFood) {
      // Golden Star/Pulse Glow
      this.ctx.fillStyle = '#ffd700';
      this.ctx.shadowColor = '#ffd700';
      this.ctx.shadowBlur = 18;
      
      this.ctx.beginPath();
      this.ctx.arc(x + center, y + center, radius, 0, Math.PI * 2);
      this.ctx.fill();
      
      // Outer orbits ring
      this.ctx.strokeStyle = 'rgba(255, 215, 0, 0.4)';
      this.ctx.lineWidth = 2;
      this.ctx.beginPath();
      this.ctx.arc(x + center, y + center, radius + 4, 0, Math.PI * 2);
      this.ctx.stroke();
    } else {
      // Standard themed food
      const color = this.getActiveThemeColor();
      this.ctx.fillStyle = color;
      this.ctx.shadowColor = color;
      this.ctx.shadowBlur = 14;
      
      this.ctx.beginPath();
      this.ctx.arc(x + center, y + center, radius, 0, Math.PI * 2);
      this.ctx.fill();
    }
    
    this.ctx.restore();
  }

  drawSnake() {
    this.ctx.save();
    
    const isRainbow = this.currentThemeName === 'rainbow';
    const theme = this.themes[this.currentThemeName];
    
    this.snake.forEach((segment, index) => {
      const x = segment.x * this.cellSize;
      const y = segment.y * this.cellSize;
      
      // Calculate color along segment index
      let color;
      let glowColor;
      
      if (isRainbow) {
        const hue = (index * 20 + performance.now() / 8) % 360;
        color = `hsl(${hue}, 100%, 55%)`;
        glowColor = `hsla(${hue}, 100%, 55%, 0.6)`;
      } else {
        color = theme.body;
        glowColor = theme.glow;
      }
      
      this.ctx.fillStyle = color;
      this.ctx.shadowBlur = index === 0 ? 16 : 10;
      this.ctx.shadowColor = glowColor;
      
      // Scale down body segments progressively towards the tail (tapering tail)
      const ratio = 1 - (index / this.snake.length) * 0.35;
      const padding = (this.cellSize * (1 - ratio)) / 2;
      const size = this.cellSize * ratio;
      
      const drawX = x + padding;
      const drawY = y + padding;
      
      this.ctx.beginPath();
      
      // Draw head with rounded nose based on active direction
      if (index === 0) {
        const radius = size / 1.8;
        const hx = drawX + size / 2;
        const hy = drawY + size / 2;
        
        // Rounded head direction mapping
        const dir = this.direction;
        let tl = 6, tr = 6, bl = 6, br = 6; // Corners roundness
        
        if (dir.x > 0) { tr = radius; br = radius; }      // Moving Right
        else if (dir.x < 0) { tl = radius; bl = radius; } // Moving Left
        else if (dir.y > 0) { bl = radius; br = radius; } // Moving Down
        else if (dir.y < 0) { tl = radius; tr = radius; } // Moving Up
        
        this.ctx.roundRect(drawX, drawY, size, size, [tl, tr, br, bl]);
        this.ctx.fill();
        
        // Draw little cute neon green/blue glowing eyes!
        this.ctx.fillStyle = '#ffffff';
        this.ctx.shadowBlur = 0;
        const eyeSize = 3;
        const eyeOffset = size / 4;
        
        if (dir.x > 0) { // Right
          this.ctx.fillRect(drawX + size - eyeOffset - 3, drawY + eyeOffset, eyeSize, eyeSize);
          this.ctx.fillRect(drawX + size - eyeOffset - 3, drawY + size - eyeOffset - 3, eyeSize, eyeSize);
        } else if (dir.x < 0) { // Left
          this.ctx.fillRect(drawX + eyeOffset, drawY + eyeOffset, eyeSize, eyeSize);
          this.ctx.fillRect(drawX + eyeOffset, drawY + size - eyeOffset - 3, eyeSize, eyeSize);
        } else if (dir.y > 0) { // Down
          this.ctx.fillRect(drawX + eyeOffset, drawY + size - eyeOffset - 3, eyeSize, eyeSize);
          this.ctx.fillRect(drawX + size - eyeOffset - 3, drawY + size - eyeOffset - 3, eyeSize, eyeSize);
        } else if (dir.y < 0) { // Up
          this.ctx.fillRect(drawX + eyeOffset, drawY + eyeOffset, eyeSize, eyeSize);
          this.ctx.fillRect(drawX + size - eyeOffset - 3, drawY + eyeOffset, eyeSize, eyeSize);
        }
      } else {
        // Standard body segment - rounded squares
        this.ctx.roundRect(drawX, drawY, size, size, 4);
        this.ctx.fill();
      }
    });
    
    this.ctx.restore();
  }

  drawBanners() {
    const now = performance.now();
    this.banners = this.banners.filter(b => now - b.createdAt < b.duration);
    
    this.banners.forEach(b => {
      const elapsed = now - b.createdAt;
      const progress = elapsed / b.duration;
      
      // Calculate smooth scale up & fade out
      if (progress < 0.25) {
        b.scale = 0.5 + (progress / 0.25) * 0.5; // Scale up to 1.0
        b.alpha = (progress / 0.25);
      } else if (progress > 0.75) {
        b.alpha = 1.0 - ((progress - 0.75) / 0.25); // Fade out to 0
      } else {
        b.scale = 1.0;
        b.alpha = 1.0;
      }
      
      this.ctx.save();
      this.ctx.globalAlpha = b.alpha;
      this.ctx.textAlign = 'center';
      
      const themeColor = this.getActiveThemeColor();
      
      // Text drop shadow glow
      this.ctx.shadowColor = themeColor;
      this.ctx.shadowBlur = 20;
      
      // Main Heading
      this.ctx.font = `900 ${Math.floor(28 * b.scale)}px "Orbitron"`;
      this.ctx.fillStyle = '#ffffff';
      this.ctx.fillText(b.text, this.canvas.width / 2, this.canvas.height / 2 - 10);
      
      // Subtext
      this.ctx.shadowBlur = 5;
      this.ctx.font = `bold ${Math.floor(12 * b.scale)}px "Outfit"`;
      this.ctx.fillStyle = themeColor;
      this.ctx.fillText(b.sub, this.canvas.width / 2, this.canvas.height / 2 + 15);
      
      this.ctx.restore();
    });
  }
}

// Instantiate the game when resources loaded
window.addEventListener('load', () => {
  window.gameEngine = new Game();
});
