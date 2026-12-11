const db = require('../db');

// Получение турнира с участниками
function getTournament(id) {
  const tournament = db.prepare(`
    SELECT
      id,
      title,
      game,
      date,
      participants_count AS maxParticipants,
      status,
      (
        SELECT COUNT(*)
        FROM participants
        WHERE tournament_id = tournaments.id
      ) AS participantsCount
    FROM tournaments
    WHERE id = ?
  `).get(id);

  if (!tournament) return null;

  const participants = db.prepare(`
    SELECT id, name
    FROM participants
    WHERE tournament_id = ?
    ORDER BY position
  `).all(id);

  return { ...tournament, participants };
}

// Автоматическое определение статуса турнира
function syncTournamentStatus(tournamentId) {
  const { maxRound } = db.prepare(`
    SELECT MAX(round_number) AS maxRound
    FROM matches
    WHERE tournament_id = ?
  `).get(tournamentId);

  let status = 'Запланирован';

  if (maxRound !== null) {
    // Проверяем финальный матч
    const finalMatch = db.prepare(`
      SELECT status, winner_id
      FROM matches
      WHERE tournament_id = ?
        AND round_number = ?
      ORDER BY match_number
      LIMIT 1
    `).get(tournamentId, maxRound);

    if (
      finalMatch?.status === 'completed' &&
      finalMatch.winner_id !== null
    ) {
      status = 'Завершён';
    } else {
      // Проверяем, были ли завершены другие матчи
      const completed = db.prepare(`
        SELECT COUNT(*) AS count
        FROM matches
        WHERE tournament_id = ?
          AND status = 'completed'
      `).get(tournamentId).count;

      if (completed > 0) {
        status = 'В процессе';
      }
    }
  }

  db.prepare(`
    UPDATE tournaments
    SET status = ?
    WHERE id = ?
  `).run(status, tournamentId);

  return status;
}


function syncAllTournamentStatuses() {
  db.prepare('SELECT id FROM tournaments')
    .all()
    .forEach((tournament) => syncTournamentStatus(tournament.id));
}

module.exports = {
  getTournament,
  syncTournamentStatus,
  syncAllTournamentStatuses,
};
