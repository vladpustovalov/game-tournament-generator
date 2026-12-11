const express = require('express');

const db = require('../db');
const { syncTournamentStatus } = require('../services/tournamentService');
const { getBracket, rebuildAfterRound } = require('../services/bracket');

const router = express.Router();

/* РЕДАКТИРОВАНИЕ МАТЧЕЙ */

// Изменение участника в конкретном матче
router.patch('/:id/participant', (req, res) => {
  const matchId = Number(req.params.id);
  const slot = Number(req.body.slot);
  const manual = req.body.manual !== false;

  const participantId =
    req.body.participantId === null
      ? null
      : Number(req.body.participantId);

  const match = db.prepare(`
    SELECT * FROM matches WHERE id = ?
  `).get(matchId);

  if (!match) {
    return res.status(404).json({ error: 'Матч не найден' });
  }

  if (![1, 2].includes(slot)) {
    return res.status(400).json({ error: 'Неверный номер слота' });
  }

  if (
    participantId !== null &&
    !Number.isSafeInteger(participantId)
  ) {
    return res.status(400).json({
      error: 'Некорректный ID участника'
    });
  }

  if (!manual && participantId !== null) {
    return res.status(400).json({
      error: 'Автоматический слот не может содержать ручное назначение'
    });
  }

  if (participantId !== null) {
    const participant = db.prepare(`
      SELECT id FROM participants
      WHERE id = ? AND tournament_id = ?
    `).get(participantId, match.tournament_id);

    if (!participant) {
      return res.status(400).json({
        error: 'Участник не принадлежит этому турниру'
      });
    }

    const otherSlot = slot === 1
      ? match.participant2_id
      : match.participant1_id;

    if (otherSlot === participantId) {
      return res.status(400).json({
        error: 'Нельзя поставить одного участника на обе стороны матча'
      });
    }

    const duplicate = db.prepare(`
      SELECT id FROM matches
      WHERE tournament_id = ?
        AND round_number = ?
        AND id <> ?
        AND (
          participant1_id = ?
          OR participant2_id = ?
        )
    `).get(
      match.tournament_id,
      match.round_number,
      matchId,
      participantId,
      participantId
    );

    if (duplicate) {
      return res.status(400).json({
        error: 'Этот участник уже находится в другом матче данного раунда'
      });
    }
  }

  const participantColumn = slot === 1
    ? 'participant1_id'
    : 'participant2_id';

  const manualColumn = slot === 1
    ? 'participant1_manual'
    : 'participant2_manual';

  const transaction = db.transaction(() => {
    db.prepare(`
      UPDATE matches
      SET
        ${participantColumn} = ?,
        ${manualColumn} = ?,
        winner_id = NULL,
        score1 = NULL,
        score2 = NULL
      WHERE id = ?
    `).run(
      participantId,
      manual ? 1 : 0,
      matchId
    );

    const updated = db.prepare(`
      SELECT participant1_id, participant2_id
      FROM matches
      WHERE id = ?
    `).get(matchId);

    const first = updated.participant1_id;
    const second = updated.participant2_id;

    let status = 'pending';
    let winner = null;

    if (first === null && second === null) {
      status = 'empty';
    } else if (first === null || second === null) {
      status = 'bye';
      winner = first ?? second;
    }

    db.prepare(`
      UPDATE matches
      SET status = ?, winner_id = ?
      WHERE id = ?
    `).run(status, winner, matchId);

    // Для автоматического слота заново получаем результат
    // предыдущего раунда.
    const startRound = manual
      ? match.round_number
      : Math.max(1, match.round_number - 1);

    rebuildAfterRound(db, match.tournament_id, startRound);
  });

  transaction();

  syncTournamentStatus(match.tournament_id);

  res.json(getBracket(db, match.tournament_id));
});

// Изменение даты и времени матча
router.patch('/:id/date', (req, res) => {
  const matchId = Number(req.params.id);
  const matchDate = req.body.matchDate;

  const match = db.prepare(`
    SELECT tournament_id FROM matches WHERE id = ?
  `).get(matchId);

  if (!match) {
    return res.status(404).json({ error: 'Матч не найден' });
  }

  if (
    matchDate !== null &&
    (
      typeof matchDate !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(matchDate) ||
      !Number.isFinite(Date.parse(matchDate))
    )
  ) {
    return res.status(400).json({
      error: 'Некорректная дата матча'
    });
  }

  db.prepare(`
    UPDATE matches SET match_date = ?
    WHERE id = ?
  `).run(matchDate, matchId);

  res.json(getBracket(db, match.tournament_id));
});

// Выбор победителя матча
router.patch('/:id/winner', (req, res) => {
  const matchId = Number(req.params.id);
  const winnerId = Number(req.body.winnerId);

  const match = db.prepare(`
    SELECT * FROM matches WHERE id = ?
  `).get(matchId);

  if (!match) {
    return res.status(404).json({ error: 'Матч не найден' });
  }

  if (
    !Number.isSafeInteger(winnerId) ||
    !match.participant1_id ||
    !match.participant2_id ||
    ![match.participant1_id, match.participant2_id].includes(winnerId)
  ) {
    return res.status(400).json({
      error: 'Выбери одного из участников данного матча'
    });
  }

  const transaction = db.transaction(() => {
    db.prepare(`
      UPDATE matches
      SET winner_id = ?, status = 'completed'
      WHERE id = ?
    `).run(winnerId, matchId);

    // Победитель переходит в следующий раунд
    // Все последующие результаты пересчитываются.
    rebuildAfterRound(
      db,
      match.tournament_id,
      match.round_number
    );
  });

  transaction();

  // Обновляем статус турнира
  syncTournamentStatus(match.tournament_id);

  res.json(getBracket(db, match.tournament_id));
});

module.exports = router;
