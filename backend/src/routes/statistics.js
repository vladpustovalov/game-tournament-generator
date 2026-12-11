const express = require('express');

const db = require('../db');
const {
    getAvailableGames,
    getGameStatistics,
} = require('../services/statistics');

const router = express.Router();

// Получение списка игр для фильтра статистики.
router.get('/games', (req, res) => {
    res.json(getAvailableGames(db));
});

// Получение общей статистики по всем турнирам выбранной игры.
router.get('/game', (req, res) => {
    const game = typeof req.query.game === 'string'
        ? req.query.game.trim()
        : '';

    if (!game) {
        return res.status(400).json({
            error: 'Не указана игра для получения статистики',
        });
    }

    const statistics = getGameStatistics(db, game);

    if (!statistics) {
        return res.status(404).json({
            error: 'Для выбранной игры турниры не найдены',
        });
    }

    res.json(statistics);
});

module.exports = router;