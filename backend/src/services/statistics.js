<<<<<<< HEAD

function getTournamentStatistics(db, tournamentId) {
    // Получаем информацию о турнире
    const tournament = db.prepare(`
    SELECT
      id,
      title,
      game,
      date,
      status,
      participants_count AS maxParticipants
    FROM tournaments
    WHERE id = ?
  `).get(tournamentId);
=======
function getTournamentStatistics(db, tournamentId) {
    const tournament = db.prepare(`
        SELECT
            id,
            title,
            game,
            date,
            status,
            participants_count AS maxParticipants
        FROM tournaments
        WHERE id = ?
    `).get(tournamentId);
>>>>>>> e99947e (refactor: split large frontend and backend files into smaller modules)

    if (!tournament) {
        return null;
    }

<<<<<<< HEAD
    // Получаем участников
    const participants = db.prepare(`
    SELECT id, name
    FROM participants
    WHERE tournament_id = ?
    ORDER BY position
  `).all(tournamentId);

    // Получаем матчи турнира
    const matches = db.prepare(`
    SELECT
      round_number,
      participant1_id,
      participant2_id,
      winner_id,
      status
    FROM matches
    WHERE tournament_id = ?
    ORDER BY round_number, match_number
  `).all(tournamentId);

    // Инициализируем статистику каждого участника
=======
    const participants = db.prepare(`
        SELECT id, name
        FROM participants
        WHERE tournament_id = ?
        ORDER BY position
    `).all(tournamentId);

    const matches = db.prepare(`
        SELECT
            round_number,
            participant1_id,
            participant2_id,
            winner_id,
            status
        FROM matches
        WHERE tournament_id = ?
        ORDER BY round_number, match_number
    `).all(tournamentId);

>>>>>>> e99947e (refactor: split large frontend and backend files into smaller modules)
    const playerStats = new Map();

    participants.forEach((player) => {
        playerStats.set(player.id, {
            id: player.id,
            name: player.name,
            wins: 0,
            losses: 0,
            matchesPlayed: 0,
            winPercentage: 0,
        });
    });

    let matchesPlayed = 0;
    let matchesPending = 0;
    let byeCount = 0;

<<<<<<< HEAD
    // Обрабатываем результаты матчей
=======
>>>>>>> e99947e (refactor: split large frontend and backend files into smaller modules)
    for (const match of matches) {
        if (match.status === 'bye') {
            byeCount++;
            continue;
        }

        if (
            match.status === 'completed' &&
            match.participant1_id !== null &&
            match.participant2_id !== null &&
            match.winner_id !== null
        ) {
            const winner = playerStats.get(match.winner_id);
<<<<<<< HEAD

            const loserId =
                match.winner_id === match.participant1_id
                    ? match.participant2_id
                    : match.winner_id === match.participant2_id
                        ? match.participant1_id
                        : null;

            const loser = loserId === null
                ? null
                : playerStats.get(loserId);

            // Учитываем только корректный результат
=======
            const loserId = match.winner_id === match.participant1_id
                ? match.participant2_id
                : match.winner_id === match.participant2_id
                    ? match.participant1_id
                    : null;
            const loser = loserId === null ? null : playerStats.get(loserId);

>>>>>>> e99947e (refactor: split large frontend and backend files into smaller modules)
            if (!winner || !loser) continue;

            winner.wins++;
            winner.matchesPlayed++;
<<<<<<< HEAD

            loser.losses++;
            loser.matchesPlayed++;

=======
            loser.losses++;
            loser.matchesPlayed++;
>>>>>>> e99947e (refactor: split large frontend and backend files into smaller modules)
            matchesPlayed++;
        } else if (
            match.status === 'pending' &&
            match.participant1_id !== null &&
            match.participant2_id !== null
        ) {
            matchesPending++;
        }
    }

<<<<<<< HEAD
    // Рассчитываем процент побед
=======
>>>>>>> e99947e (refactor: split large frontend and backend files into smaller modules)
    const leaderboard = [...playerStats.values()]
        .map((player) => ({
            ...player,
            winPercentage: player.matchesPlayed > 0
<<<<<<< HEAD
                ? Math.round(
                    (player.wins / player.matchesPlayed) * 100
                )
=======
                ? Math.round((player.wins / player.matchesPlayed) * 100)
>>>>>>> e99947e (refactor: split large frontend and backend files into smaller modules)
                : 0,
        }))
        .sort((a, b) =>
            b.wins - a.wins ||
            b.winPercentage - a.winPercentage ||
            a.losses - b.losses
        );

<<<<<<< HEAD
    // Количество раундов
=======
>>>>>>> e99947e (refactor: split large frontend and backend files into smaller modules)
    const roundsCount = matches.reduce(
        (max, match) => Math.max(max, match.round_number),
        0
    );

<<<<<<< HEAD
    // Общее число матчей, необходимое для определения победителя
    // В Single Elimination: количество участников минус один.
    const matchesRequired = Math.max(
        0,
        participants.length - 1
    );

    const matchesRemaining = Math.max(
        0,
        matchesRequired - matchesPlayed
    );

=======
    const matchesRequired = Math.max(0, participants.length - 1);
    const matchesRemaining = Math.max(0, matchesRequired - matchesPlayed);
>>>>>>> e99947e (refactor: split large frontend and backend files into smaller modules)
    const completionPercentage = matchesRequired > 0
        ? Math.round((matchesPlayed / matchesRequired) * 100)
        : 0;

<<<<<<< HEAD
    // Определяем победителя только по завершённому финалу
    let champion = null;

    if (roundsCount > 0) {
        const finalMatch = matches.find(
            (match) =>
                match.round_number === roundsCount &&
                match.status === 'completed' &&
                match.winner_id !== null
=======
    let champion = null;

    if (roundsCount > 0) {
        const finalMatch = matches.find((match) =>
            match.round_number === roundsCount &&
            match.status === 'completed' &&
            match.winner_id !== null
>>>>>>> e99947e (refactor: split large frontend and backend files into smaller modules)
        );

        if (finalMatch) {
            champion = participants.find(
                (player) => player.id === finalMatch.winner_id
            ) ?? null;
        }
    }

    return {
        tournament: {
            ...tournament,
            participantsCount: participants.length,
        },
<<<<<<< HEAD

=======
>>>>>>> e99947e (refactor: split large frontend and backend files into smaller modules)
        summary: {
            totalParticipants: participants.length,
            matchesRequired,
            matchesPlayed,
            matchesPending,
            matchesRemaining,
            roundsCount,
            byeCount,
            completionPercentage,
            totalWins: matchesPlayed,
            totalLosses: matchesPlayed,
            champion,
        },
<<<<<<< HEAD

=======
        participants: leaderboard,
    };
}

// Список игр, для которых в базе уже созданы турниры.
function getAvailableGames(db) {
    return db.prepare(`
        SELECT MIN(TRIM(game)) AS game
        FROM tournaments
        WHERE TRIM(game) <> ''
        GROUP BY LOWER(TRIM(game))
        ORDER BY LOWER(MIN(TRIM(game)))
    `).all().map((row) => row.game);
}

// Общая статистика по всем турнирам выбранной игры.
// Одинаковые имена участников объединяются без учёта регистра и пробелов по краям.
function getGameStatistics(db, game) {
    const tournaments = db.prepare(`
        SELECT id, title, game, participants_count
        FROM tournaments
        WHERE LOWER(TRIM(game)) = LOWER(TRIM(?))
        ORDER BY rowid DESC
    `).all(game);

    if (tournaments.length === 0) {
        return null;
    }

    const participants = db.prepare(`
        SELECT
            p.id,
            p.tournament_id AS tournamentId,
            p.name
        FROM participants p
        INNER JOIN tournaments t ON t.id = p.tournament_id
        WHERE LOWER(TRIM(t.game)) = LOWER(TRIM(?))
    `).all(game);

    const statsByName = new Map();
    const statsByParticipantId = new Map();
    const participantCounts = new Map();

    for (const participant of participants) {
        const normalizedName = participant.name.trim().toLowerCase();
        let stats = statsByName.get(normalizedName);

        if (!stats) {
            stats = {
                name: participant.name.trim(),
                tournamentIds: new Set(),
                wins: 0,
                losses: 0,
                matchesPlayed: 0,
            };
            statsByName.set(normalizedName, stats);
        }

        stats.tournamentIds.add(participant.tournamentId);
        statsByParticipantId.set(participant.id, stats);
        participantCounts.set(
            participant.tournamentId,
            (participantCounts.get(participant.tournamentId) || 0) + 1
        );
    }

    const tournamentIds = tournaments.map((tournament) => tournament.id);
    const placeholders = tournamentIds.map(() => '?').join(',');
    const matches = db.prepare(`
        SELECT
            participant1_id,
            participant2_id,
            winner_id,
            status
        FROM matches
        WHERE tournament_id IN (${placeholders})
    `).all(...tournamentIds);

    let matchesPlayed = 0;
    let matchesPending = 0;
    let byeCount = 0;

    for (const match of matches) {
        if (match.status === 'bye') {
            byeCount++;
            continue;
        }

        if (
            match.status === 'completed' &&
            match.participant1_id !== null &&
            match.participant2_id !== null &&
            match.winner_id !== null
        ) {
            const player1 = statsByParticipantId.get(match.participant1_id);
            const player2 = statsByParticipantId.get(match.participant2_id);

            if (!player1 || !player2) continue;

            let winner;
            let loser;

            if (match.winner_id === match.participant1_id) {
                winner = player1;
                loser = player2;
            } else if (match.winner_id === match.participant2_id) {
                winner = player2;
                loser = player1;
            } else {
                continue;
            }

            winner.wins++;
            winner.matchesPlayed++;
            loser.losses++;
            loser.matchesPlayed++;
            matchesPlayed++;
        } else if (
            match.status === 'pending' &&
            match.participant1_id !== null &&
            match.participant2_id !== null
        ) {
            matchesPending++;
        }
    }

    const matchesRequired = tournaments.reduce((total, tournament) => {
        const count = participantCounts.get(tournament.id) || 0;
        return total + Math.max(0, count - 1);
    }, 0);

    const matchesRemaining = Math.max(0, matchesRequired - matchesPlayed);
    const completionPercentage = matchesRequired > 0
        ? Math.round((matchesPlayed / matchesRequired) * 100)
        : 0;

    const leaderboard = [...statsByName.values()]
        .map((player) => ({
            name: player.name,
            participations: player.tournamentIds.size,
            wins: player.wins,
            losses: player.losses,
            matchesPlayed: player.matchesPlayed,
            winPercentage: player.matchesPlayed > 0
                ? Math.round((player.wins / player.matchesPlayed) * 100)
                : 0,
        }))
        .sort((a, b) =>
            b.wins - a.wins ||
            b.winPercentage - a.winPercentage ||
            b.matchesPlayed - a.matchesPlayed ||
            a.name.localeCompare(b.name, 'ru')
        );

    return {
        game: tournaments[0].game,
        summary: {
            tournamentsCount: tournaments.length,
            totalRegistrations: participants.length,
            uniqueParticipants: statsByName.size,
            matchesRequired,
            matchesPlayed,
            matchesPending,
            matchesRemaining,
            byeCount,
            completionPercentage,
        },
>>>>>>> e99947e (refactor: split large frontend and backend files into smaller modules)
        participants: leaderboard,
    };
}

module.exports = {
    getTournamentStatistics,
<<<<<<< HEAD
};
=======
    getAvailableGames,
    getGameStatistics,
};
>>>>>>> e99947e (refactor: split large frontend and backend files into smaller modules)
