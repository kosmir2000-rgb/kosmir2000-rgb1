class SimpleGame {
    constructor() {
        // Базовые свойства игры
        this.player = null;
        this.obstacles = [];
        this.coins = [];
        this.boosters = [];
        this.score = 0;
        this.coinCount = 0;
        this.speed = 5;
        this.isGameRunning = false;
        this.gameLoop = null;
        this.telegram = null;
    
    this.init();

        // Система бустеров
        this.activeBoosters = {
            shield: false,
            magnet: false
        };
        
        // Система улучшений (ОБНОВЛЕНО)
    this.upgrades = {
        speed: 0,
        magnet: { purchased: false, active: false, charges: 0 },
        shield: { purchased: false, active: false, charges: 0 }
    };
    
    this.totalCoins = 0;
    
    // Таймеры для улучшений
    this.upgradeTimers = {
        shield: 0,
        magnet: 0
    };
    
    this.init();
}
    
    init() {
    console.log('Игра инициализирована');
    this.setupEventListeners();
    this.loadBestScore();
    this.loadGameData();
    
    // НОВОЕ: Инициализация Telegram
    this.initTelegram();
    }
    // НОВЫЙ метод: Инициализация Telegram
initTelegram() {
    if (window.Telegram && window.Telegram.WebApp) {
        this.telegram = new TelegramIntegration(this);
        console.log('Telegram Web App инициализирован');
        
        // Скрываем стандартные кнопки, используем Telegram MainButton
        document.getElementById('start-btn').style.display = 'none';
        document.getElementById('shop-btn').style.display = 'none';
    } else {
        console.log('Запуск вне Telegram - используем стандартный интерфейс');
    }
}
    loadGameData() {
    this.totalCoins = parseInt(localStorage.getItem('totalCoins') || 0);
    const savedUpgrades = localStorage.getItem('upgrades');
    if (savedUpgrades) {
        const loadedUpgrades = JSON.parse(savedUpgrades);
        
        // ОБНОВЛЕНО: Конвертируем старую структуру в новую
        if (typeof loadedUpgrades.magnet === 'boolean') {
            // Старая структура - конвертируем в новую
            this.upgrades = {
                speed: loadedUpgrades.speed || 0,
                magnet: { 
                    purchased: loadedUpgrades.magnet || false, 
                    active: false, 
                    charges: loadedUpgrades.magnet ? 3 : 0 
                },
                shield: { 
                    purchased: loadedUpgrades.shield || false, 
                    active: false, 
                    charges: loadedUpgrades.shield ? 3 : 0 
                }
            };
        } else {
            // Новая структура
            this.upgrades = loadedUpgrades;
        }
    }
    this.updateShopDisplay();
    this.updateUpgradeButtons(); // ОБНОВЛЕНО: Обновляем кнопки при загрузке
}
    
    setupEventListeners() {
        document.getElementById('start-btn').addEventListener('click', () => {
            console.log('Нажата кнопка Старт');
            this.startGame();
        });
        
        document.getElementById('restart-btn').addEventListener('click', () => {
            console.log('Нажата кнопка Рестарт');
            this.restartGame();
        });
        // НОВОЕ: Кнопка магазина из экрана окончания игры
    document.getElementById('shop-from-gameover-btn').addEventListener('click', () => {
        this.showScreen('shop-screen');
    });
        // НОВОЕ: Кнопка магазина
        document.getElementById('shop-btn').addEventListener('click', () => {
            this.showScreen('shop-screen');
        });
        
        // НОВОЕ: Кнопка назад из магазина
        document.getElementById('back-btn').addEventListener('click', () => {
            this.showScreen('start-screen');
        });
        
        // Обработчики покупок (НОВОЕ)
        document.querySelectorAll('.buy-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const item = e.target.closest('.shop-item').dataset.item;
                this.buyUpgrade(item);
            });
        });
        // НОВОЕ: Кнопки активации улучшений во время игры
    document.getElementById('activate-shield-btn').addEventListener('click', () => {
        this.activateUpgrade('shield');
    });
    
    document.getElementById('activate-magnet-btn').addEventListener('click', () => {
        this.activateUpgrade('magnet');
    });
        // Управление с клавиатуры
        document.addEventListener('keydown', (e) => {
            if (!this.isGameRunning) return;
            
            switch(e.code) {
                case 'ArrowLeft':
                    this.movePlayer('left');
                    break;
                case 'ArrowRight':
                    this.movePlayer('right');
                    break;
                case 'ArrowUp':
                    this.movePlayer('up');
                    break;
                case 'ArrowDown':
                    this.movePlayer('down');
                    break;
            }
        });
        
        // Свайпы для мобильных
        this.setupTouchControls();
    }
    
    setupTouchControls() {
        let startX, startY;
        
        document.getElementById('game-area').addEventListener('touchstart', (e) => {
            startX = e.touches[0].clientX;
            startY = e.touches[0].clientY;
            e.preventDefault();
        });
        
        document.getElementById('game-area').addEventListener('touchend', (e) => {
            if (!startX || !startY || !this.isGameRunning) return;
            
            const endX = e.changedTouches[0].clientX;
            const endY = e.changedTouches[0].clientY;
            
            const diffX = endX - startX;
            const diffY = endY - startY;
            
            if (Math.abs(diffX) > Math.abs(diffY)) {
                if (diffX > 50) this.movePlayer('right');
                else if (diffX < -50) this.movePlayer('left');
            } else {
                if (diffY > 50) this.movePlayer('down');
                else if (diffY < -50) this.movePlayer('up');
            }
            
            e.preventDefault();
        });
    }
    
    showScreen(screenId) {
        console.log('Переключаем на экран:', screenId);
        document.querySelectorAll('.screen').forEach(screen => {
            screen.classList.add('hidden');
        });
        document.getElementById(screenId).classList.remove('hidden');
        
        // НОВОЕ: Обновляем отображение при показе стартового экрана
        if (screenId === 'start-screen') {
            this.updateShopDisplay();
        }
    }
    
    createPlayer() {
        const gameArea = document.getElementById('game-area');
        console.log('Создаем игрока в области:', gameArea);
        
        const player = document.createElement('img');
        player.className = 'player';
        player.id = 'player';
        player.src = 'assets/images/player.png';
        player.style.width = '50px';
        player.style.height = '50px';
        player.style.left = '100px';
        player.style.top = '50%';
        player.style.position = 'absolute';
        player.style.transform = 'translateY(-50%)';
        
        gameArea.appendChild(player);
        console.log('Игрок создан:', player);
        return player;
    }
    
    movePlayer(direction) {
    if (!this.player) {
        console.log('Игрок не найден!');
        return;
    }
    
    const gameArea = document.getElementById('game-area');
    const gameRect = gameArea.getBoundingClientRect();
    const step = 80;
    
    let newLeft = parseInt(this.player.style.left) || 100;
    let newTop = parseInt(this.player.style.top) || gameRect.height / 2;
    
    console.log('Движение:', direction, 'текущая позиция:', newLeft, newTop);
    
    // Рассчитываем новую позицию
    switch(direction) {
        case 'left':
            newLeft = Math.max(50, newLeft - step);
            break;
        case 'right':
            newLeft = Math.min(gameRect.width - 100, newLeft + step);
            break;
        case 'up':
            newTop = Math.max(50, newTop - step);
            break;
        case 'down':
            newTop = Math.min(gameRect.height - 50, newTop + step);
            break;
    }
        
       // НОВОЕ: Плавное перемещение через CSS трансформацию
    this.smoothMovePlayer(newLeft, newTop);
}

// НОВЫЙ метод: Плавное перемещение игрока
smoothMovePlayer(targetLeft, targetTop) {
    if (!this.player) return;
    
    // Устанавливаем целевую позицию
    this.player.style.left = targetLeft + 'px';
    this.player.style.top = targetTop + 'px';
    
    // Добавляем класс анимации
    this.player.classList.add('moving');
    
    // Убираем класс анимации после завершения перехода
    setTimeout(() => {
        if (this.player) {
            this.player.classList.remove('moving');
        }
    }, 150);
    
    // Проверяем столкновения после небольшой задержки
    setTimeout(() => {
        this.checkCollisions();
    }, 100);
}
    
    
    createObstacle() {
    const gameArea = document.getElementById('game-area');
    const obstacle = document.createElement('img');
    obstacle.className = 'obstacle';
    
    const obstacleTypes = ['obstacle1.png', 'obstacle2.png', 'obstacle3.png'];
    const randomType = obstacleTypes[Math.floor(Math.random() * obstacleTypes.length)];
    obstacle.src = 'assets/images/' + randomType;
    obstacle.style.width = '50px';
    obstacle.style.height = '50px';
    obstacle.style.position = 'absolute';
    
    const top = Math.random() * (gameArea.offsetHeight - 100) + 50;
    const startX = gameArea.offsetWidth + 50; // Начинаем за правым краем
    
    obstacle.style.left = startX + 'px';
    obstacle.style.top = top + 'px';
    
    gameArea.appendChild(obstacle);
    
    this.obstacles.push({
        element: obstacle,
        x: startX, // Сохраняем абсолютную позицию
        y: top,
        type: randomType
    });
}

createCoin() {
    const gameArea = document.getElementById('game-area');
    const coin = document.createElement('img');
    coin.className = 'coin';
    coin.src = 'assets/images/coin.png';
    coin.style.width = '30px';
    coin.style.height = '30px';
    coin.style.position = 'absolute';
    
    const top = Math.random() * (gameArea.offsetHeight - 60) + 30;
    const startX = gameArea.offsetWidth + 30; // Начинаем за правым краем
    
    coin.style.left = startX + 'px';
    coin.style.top = top + 'px';
    
    // Анимация вращения
    coin.style.transition = 'transform 2s linear infinite';
    
    gameArea.appendChild(coin);
    
    this.coins.push({
        element: coin,
        x: startX, // Сохраняем абсолютную позицию
        y: top
    });
}

createBooster() {
    if (Math.random() < 0.01) {
        const gameArea = document.getElementById('game-area');
        const booster = document.createElement('img');
        booster.className = 'booster';
        
        const type = Math.random() > 0.5 ? 'shield' : 'magnet';
        booster.src = 'assets/images/' + type + '.png';
        booster.style.width = '40px';
        booster.style.height = '40px';
        booster.style.position = 'absolute';
        booster.setAttribute('data-type', type);
        
        const top = Math.random() * (gameArea.offsetHeight - 60) + 30;
        const startX = gameArea.offsetWidth + 40; // Начинаем за правым краем
        
        booster.style.left = startX + 'px';
        booster.style.top = top + 'px';
        
        gameArea.appendChild(booster);
        this.boosters.push({
            element: booster,
            x: startX, // Сохраняем абсолютную позицию
            y: top,
            type: type
        });
    }
}
    // НОВЫЙ метод: Безопасное удаление игрового объекта
safeRemoveObject(obj, array, index) {
    // Немедленно удаляем из массива
    array.splice(index, 1);
    
    // Плавно удаляем из DOM
    obj.element.classList.add('collected');
    setTimeout(() => {
        if (obj.element && obj.element.parentNode) {
            obj.element.remove();
        }
    }, 200);
}
    updateGame() {
    if (!this.isGameRunning) return;
    
    // Двигаем препятствия (ОБНОВЛЕНО: фиксированная скорость)
    this.obstacles.forEach((obstacle, index) => {
        obstacle.x -= 5; // Фиксированная скорость вместо this.speed
        obstacle.element.style.left = obstacle.x + 'px';
        
        if (obstacle.x < -50) {
            obstacle.element.remove();
            this.obstacles.splice(index, 1);
        }
    });
    
    // Двигаем монеты (ОБНОВЛЕНО: фиксированная скорость)
    this.coins.forEach((coin, index) => {
        coin.x -= 5; // Фиксированная скорость вместо this.speed
        coin.element.style.left = coin.x + 'px';
        
        if (coin.x < -30) {
            coin.element.remove();
            this.coins.splice(index, 1);
        }
    });
    
    // Двигаем бустеры (ОБНОВЛЕНО: фиксированная скорость)
    this.boosters.forEach((booster, index) => {
        booster.x -= 5; // Фиксированная скорость вместо this.speed
        booster.element.style.left = booster.x + 'px';
        
        if (booster.x < -40) {
            booster.element.remove();
            this.boosters.splice(index, 1);
        }
    });
    
    // Увеличиваем счет (ОБНОВЛЕНО: счет за пройденное расстояние)
    this.score += 0.1;
    document.getElementById('score').textContent = Math.floor(this.score);
    
    // Увеличиваем сложность через частоту появления объектов
    if (Math.floor(this.score) % 50 === 0) {
        this.speed += 0.05;
    }
    
    this.checkCollisions();
}
    
    checkCollisions() {
    if (!this.player) {
        console.log('Нет игрока для проверки столкновений!');
        return;
    }
    
    const playerRect = this.player.getBoundingClientRect();
    
    // Проверка столкновений с препятствиями (в обратном порядке чтобы избежать проблем с индексами)
    for (let i = this.obstacles.length - 1; i >= 0; i--) {
        const obstacle = this.obstacles[i];
        const obstacleRect = obstacle.element.getBoundingClientRect();
        
        if (this.isColliding(playerRect, obstacleRect)) {
            if (this.activeBoosters.shield || this.upgrades.shield.active) {
                // Щит защищает - плавное исчезновение препятствия
                this.safeRemoveObject(obstacle, this.obstacles, i);
                this.score += 10;
                console.log('Щит защитил! +10 очков');
            } else {
                console.log('Столкновение с препятствием!');
                this.gameOver();
                return;
            }
        }
    }
    
    // Проверка сбора монет (в обратном порядке)
    for (let i = this.coins.length - 1; i >= 0; i--) {
        const coin = this.coins[i];
        const coinRect = coin.element.getBoundingClientRect();
        
        const magnetRadius = (this.activeBoosters.magnet || this.upgrades.magnet.active) ? 100 : 0;
        
        if (this.isColliding(playerRect, coinRect, magnetRadius)) {
            // Сбор монеты
            this.safeRemoveObject(coin, this.coins, i);
            this.coinCount++;
            document.getElementById('coins').textContent = this.coinCount;
            console.log('Монета собрана! Всего:', this.coinCount);
        }
    }
    
    // Проверка сбора бустеров (в обратном порядке)
    for (let i = this.boosters.length - 1; i >= 0; i--) {
        const booster = this.boosters[i];
        const boosterRect = booster.element.getBoundingClientRect();
        
        if (this.isColliding(playerRect, boosterRect)) {
            // Сбор бустера
            this.safeRemoveObject(booster, this.boosters, i);
            this.activateBooster(booster.type);
        }
    }
}
    
    activateBooster(type) {
        console.log('Активирован бустер:', type);
        this.activeBoosters[type] = true;
        
        // Визуальный эффект
        if (type === 'shield') {
            this.player.style.border = '3px solid blue';
            this.player.style.boxShadow = '0 0 10px blue';
        } else if (type === 'magnet') {
            this.player.style.border = '3px solid red';
            this.player.style.boxShadow = '0 0 10px red';
        }
        
        // Автоотключение через 5 секунд
        setTimeout(() => {
            this.deactivateBooster(type);
        }, 5000);
    }
    
    deactivateBooster(type) {
        this.activeBoosters[type] = false;
        if (this.player) {
            this.player.style.border = 'none';
            this.player.style.boxShadow = 'none';
        }
        console.log('Бустер деактивирован:', type);
    }
    
    isColliding(rect1, rect2, extraRadius = 0) {
        return !(rect1.right + extraRadius < rect2.left || 
                rect1.left - extraRadius > rect2.right || 
                rect1.bottom + extraRadius < rect2.top || 
                rect1.top - extraRadius > rect2.bottom);
    }
    
    // НОВОЕ: Покупка улучшений
    buyUpgrade(item) {
    const prices = {
        speed: 100,
        magnet: 200,
        shield: 150
    };
    
    const price = prices[item];
    
    if (this.totalCoins >= price) {
        this.totalCoins -= price;
        
        switch(item) {
            case 'speed':
                this.upgrades.speed++;
                break;
            case 'magnet':
                this.upgrades.magnet.purchased = true;
                this.upgrades.magnet.charges += 3; // 3 заряда при покупке
                break;
            case 'shield':
                this.upgrades.shield.purchased = true;
                this.upgrades.shield.charges += 3; // 3 заряда при покупке
                break;
        }
        
        this.saveGameData();
        this.updateShopDisplay();
        this.updateUpgradeButtons(); // НОВОЕ: Обновляем кнопки
        console.log(`Куплено улучшение: ${item}`);
    } else {
        console.log('Недостаточно монет!');
        alert('Недостаточно монет!');
    }
}
    // НОВОЕ: Активация улучшения во время игры
activateUpgrade(type) {
    if (!this.upgrades[type].purchased || this.upgrades[type].charges <= 0) {
        console.log(`Нет зарядов для ${type}`);
        return;
    }
    
    if (this.upgrades[type].active) {
        console.log(`${type} уже активен`);
        return;
    }
    
    // Используем заряд
    this.upgrades[type].charges--;
    this.upgrades[type].active = true;
    
    console.log(`Активирован ${type}. Осталось зарядов: ${this.upgrades[type].charges}`);
    
    // Визуальный эффект
    this.showUpgradeEffect(type);
    
    // Автоотключение через 15 секунд
    const duration = 15000; // 15 секунд
    setTimeout(() => {
        this.deactivateUpgrade(type);
    }, duration);
    
    // Обновляем кнопки
    this.updateUpgradeButtons();
}

// НОВОЕ: Деактивация улучшения
deactivateUpgrade(type) {
    if (!this.upgrades[type].active) return;
    
    this.upgrades[type].active = false;
    console.log(`${type} деактивирован`);
    
    // Убираем визуальный эффект
    this.hideUpgradeEffect(type);
    
    // Обновляем кнопки
    this.updateUpgradeButtons();
}

// НОВОЕ: Визуальные эффекты для улучшений
showUpgradeEffect(type) {
    if (!this.player) return;
    
    switch(type) {
        case 'shield':
            this.player.style.border = '3px solid #3498db';
            this.player.style.boxShadow = '0 0 15px #3498db';
            break;
        case 'magnet':
            this.player.style.border = '3px solid #e74c3c';
            this.player.style.boxShadow = '0 0 15px #e74c3c';
            break;
    }
}

hideUpgradeEffect(type) {
    if (!this.player) return;
    this.player.style.border = 'none';
    this.player.style.boxShadow = 'none';
}

// НОВОЕ: Обновление кнопок улучшений
updateUpgradeButtons() {
    const shieldBtn = document.getElementById('activate-shield-btn');
    const magnetBtn = document.getElementById('activate-magnet-btn');
    
    console.log('Обновление кнопок улучшений:', this.upgrades); // Добавьте для отладки

    // Щит
    if (this.upgrades.shield.purchased && this.upgrades.shield.charges > 0 && !this.upgrades.shield.active) {
        shieldBtn.classList.remove('hidden');
        shieldBtn.textContent = `🛡️ ЩИТ (${this.upgrades.shield.charges})`;
        shieldBtn.disabled = false;
    } else if (this.upgrades.shield.active) {
        shieldBtn.classList.remove('hidden');
        shieldBtn.textContent = '🛡️ ЩИТ АКТИВЕН';
        shieldBtn.disabled = true;
    } else {
        shieldBtn.classList.add('hidden');
    }
    
    // Магнит
    if (this.upgrades.magnet.purchased && this.upgrades.magnet.charges > 0 && !this.upgrades.magnet.active) {
        magnetBtn.classList.remove('hidden');
        magnetBtn.textContent = `🧲 МАГНИТ (${this.upgrades.magnet.charges})`;
        magnetBtn.disabled = false;
    } else if (this.upgrades.magnet.active) {
        magnetBtn.classList.remove('hidden');
        magnetBtn.textContent = '🧲 МАГНИТ АКТИВЕН';
        magnetBtn.disabled = true;
    } else {
        magnetBtn.classList.add('hidden');
    }
}
    // НОВОЕ: Обновление отображения магазина
    updateShopDisplay() {
        // Обновляем отображение монет
        document.getElementById('total-coins').textContent = this.totalCoins;
        
        // Обновляем кнопки магазина
        document.querySelectorAll('.shop-item').forEach(item => {
            const itemType = item.dataset.item;
            const price = parseInt(item.querySelector('.price').textContent);
            const btn = item.querySelector('.buy-btn');
            
            if (itemType === 'magnet' && this.upgrades.magnet) {
                btn.textContent = 'КУПЛЕНО';
                btn.disabled = true;
            } else if (this.totalCoins >= price) {
                btn.disabled = false;
            } else {
                btn.disabled = true;
            }
        });
    }
    
    // НОВОЕ: Сохранение данных игры
    saveGameData() {
    localStorage.setItem('totalCoins', this.totalCoins);
    localStorage.setItem('upgrades', JSON.stringify(this.upgrades));
}
    
    startGame() {
    console.log('=== ЗАПУСК ИГРЫ ===');
    
    this.clearGameArea();
    
    this.activeBoosters = { shield: false, magnet: false };
    
    this.player = this.createPlayer();
    
    this.score = 0;
    this.coinCount = 0;
    this.speed = 5 + (this.upgrades.speed * 0.5);
    this.isGameRunning = true;
    
    this.showScreen('game-screen');
    
    document.getElementById('score').textContent = '0';
    document.getElementById('coins').textContent = '0';
    
    // НОВОЕ: Обновляем кнопки улучшений при старте
    this.updateUpgradeButtons();
    
    this.gameLoop = setInterval(() => {
        this.updateGame();
        
        if (Math.random() < 0.02) this.createObstacle();
        if (Math.random() < 0.03) this.createCoin();
        if (Math.random() < 0.01) this.createBooster();
    }, 16);
    
    console.log('Игра запущена! Улучшения:', this.upgrades);
}
// Временный метод для отладки - можно удалить потом
debugUpgrades() {
    console.log('=== ДЕБАГ УЛУЧШЕНИЙ ===');
    console.log('Магнит:', this.upgrades.magnet);
    console.log('Щит:', this.upgrades.shield);
    console.log('Скорость:', this.upgrades.speed);
    console.log('Кнопка щита:', document.getElementById('activate-shield-btn'));
    console.log('Кнопка магнита:', document.getElementById('activate-magnet-btn'));
}
    
    clearGameArea() {
        const gameArea = document.getElementById('game-area');
        gameArea.innerHTML = '';
        this.obstacles = [];
        this.coins = [];
        this.boosters = [];
        console.log('Игровая область очищена');
    }
    
    restartGame() {
        this.startGame();
    }
    
    gameOver() {
    console.log('=== ИГРА ОКОНЧЕНА ===');
    this.isGameRunning = false;
    
    // Сохраняем собранные монеты
    this.totalCoins += this.coinCount;
    this.saveGameData();
    
    if (this.gameLoop) {
        clearInterval(this.gameLoop);
    }
    
    // Обновляем данные на экране окончания
    document.getElementById('final-score').textContent = Math.floor(this.score);
    document.getElementById('final-coins').textContent = this.coinCount; // НОВОЕ
    
     // НОВОЕ: Интеграция с Telegram
    if (this.telegram) {
        this.telegram.shareScore(Math.floor(this.score), this.coinCount);
        this.telegram.showRestartButton();
        setTimeout(() => this.telegram.showOffer(), 1000);
    }
    
    this.showScreen('game-over-screen');
    this.saveBestScore();
    }
    
    loadBestScore() {
        const bestScore = localStorage.getItem('bestScore') || 0;
        document.getElementById('best-score').textContent = bestScore;
    }
    
    saveBestScore() {
        const bestScore = parseInt(localStorage.getItem('bestScore') || 0);
        const currentScore = Math.floor(this.score);
        
        if (currentScore > bestScore) {
            localStorage.setItem('bestScore', currentScore);
            document.getElementById('best-score').textContent = currentScore;
        }
    }
}

// Запуск игры когда страница загрузится
window.addEventListener('load', () => {
    console.log('=== СТРАНИЦА ЗАГРУЖЕНА ===');
    window.game = new SimpleGame();
});