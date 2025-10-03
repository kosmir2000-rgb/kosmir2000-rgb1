class TelegramIntegration {
    constructor(gameInstance) {
        this.game = gameInstance;
        this.tg = window.Telegram.WebApp;
        this.init();
    }

    init() {
        console.log('Initializing Telegram Web App...');
        
        // Расширяем на весь экран
        this.tg.expand();
        
        // Настраиваем интерфейс
        this.tg.setHeaderColor('#667eea');
        this.tg.setBackgroundColor('#667eea');
        
        // Получаем данные пользователя
        this.user = this.tg.initDataUnsafe?.user;
        
        this.setupTelegramFeatures();
        this.setupMainButton();
    }

    setupTelegramFeatures() {
        // Бэк-кнопка Telegram
        this.tg.BackButton.show();
        this.tg.BackButton.onClick(() => {
            if (this.game.isGameRunning) {
                this.game.showScreen('start-screen');
                this.game.isGameRunning = false;
            } else {
                this.tg.close();
            }
        });

        // Закрытие игры
        this.tg.onEvent('viewportChanged', (e) => {
            console.log('Viewport changed:', e);
        });
    }

    setupMainButton() {
        // Кнопка "Начать игру" внизу экрана Telegram
        this.tg.MainButton.setText('🎮 НАЧАТЬ ИГРУ');
        this.tg.MainButton.show();
        this.tg.MainButton.onClick(() => {
            this.game.startGame();
            this.tg.MainButton.hide();
        });
    }

    // Показать кнопку "Играть снова" после Game Over
    showRestartButton() {
        this.tg.MainButton.setText('🔄 ИГРАТЬ СНОВА');
        this.tg.MainButton.show();
        this.tg.MainButton.onClick(() => {
            this.game.restartGame();
            this.tg.MainButton.hide();
        });
    }

    // Отправить результат в Telegram
    shareScore(score, coins) {
        if (this.tg.platform !== 'unknown') {
            this.tg.sendData(JSON.stringify({
                action: 'game_completed',
                score: score,
                coins: coins,
                userId: this.user?.id
            }));
        }
    }

    // Показать рекламу или предложение
    showOffer() {
        if (this.tg.showPopup) {
            this.tg.showPopup({
                title: '🎉 Отличный результат!',
                message: `Хочешь улучшить свои навыки? Загляни в магазин!`,
                buttons: [
                    {id: 'shop', type: 'default', text: '🛒 В магазин'},
                    {type: 'cancel'}
                ]
            }, (buttonId) => {
                if (buttonId === 'shop') {
                    this.game.showScreen('shop-screen');
                }
            });
        }
    }

    // Получить данные пользователя
    getUserData() {
        return {
            id: this.user?.id,
            firstName: this.user?.first_name,
            lastName: this.user?.last_name,
            username: this.user?.username,
            language: this.user?.language_code
        };
    }
}