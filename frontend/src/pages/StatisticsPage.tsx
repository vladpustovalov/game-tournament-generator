import { useEffect, useState } from 'react';

import type {
    GameStatistics,
    Tournament,
    TournamentStatistics,
} from '../types';

import {
    getAvailableGames,
    getGameStatistics,
    getTournamentStatistics,
    getTournaments,
} from '../services/api';

import '../styles/StatisticsPage.css';

type StatisticsMode = 'tournament' | 'game';

export default function StatisticsPage() {
    const [mode, setMode] = useState<StatisticsMode>('tournament');
    const [tournaments, setTournaments] = useState<Tournament[]>([]);
    const [games, setGames] = useState<string[]>([]);
    const [selectedTournamentId, setSelectedTournamentId] = useState('');
    const [selectedGame, setSelectedGame] = useState('');

    const [tournamentStatistics, setTournamentStatistics] =
        useState<TournamentStatistics | null>(null);
    const [gameStatistics, setGameStatistics] =
        useState<GameStatistics | null>(null);

    const [loadingList, setLoadingList] = useState(true);
    const [loadingStatistics, setLoadingStatistics] = useState(false);
    const [error, setError] = useState('');

    // Загружаем турниры и список игр для фильтров.
    useEffect(() => {
        let cancelled = false;

        Promise.all([getTournaments(), getAvailableGames()])
            .then(([tournamentData, gameData]) => {
                if (cancelled) return;

                setTournaments(tournamentData);
                setGames(gameData);

                setSelectedTournamentId((previous) =>
                    tournamentData.some((tournament) => tournament.id === previous)
                        ? previous
                        : tournamentData[0]?.id ?? ''
                );

                setSelectedGame((previous) =>
                    gameData.includes(previous)
                        ? previous
                        : gameData[0] ?? ''
                );
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : 'Ошибка загрузки данных статистики'
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoadingList(false);
            });

        return () => {
            cancelled = true;
        };
    }, []);

    // Загружаем статистику выбранного турнира.
    useEffect(() => {
        if (mode !== 'tournament' || !selectedTournamentId) {
            setTournamentStatistics(null);
            setLoadingStatistics(false);
            return;
        }

        let cancelled = false;
        setTournamentStatistics(null);
        setLoadingStatistics(true);
        setError('');

        getTournamentStatistics(selectedTournamentId)
            .then((data) => {
                if (!cancelled) setTournamentStatistics(data);
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : 'Ошибка загрузки статистики турнира'
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoadingStatistics(false);
            });

        return () => {
            cancelled = true;
        };
    }, [mode, selectedTournamentId]);

    // Загружаем общую статистику всех турниров выбранной игры.
    useEffect(() => {
        if (mode !== 'game' || !selectedGame) {
            setGameStatistics(null);
            setLoadingStatistics(false);
            return;
        }

        let cancelled = false;
        setGameStatistics(null);
        setLoadingStatistics(true);
        setError('');

        getGameStatistics(selectedGame)
            .then((data) => {
                if (!cancelled) setGameStatistics(data);
            })
            .catch((err) => {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : 'Ошибка загрузки общей статистики по игре'
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setLoadingStatistics(false);
            });

        return () => {
            cancelled = true;
        };
    }, [mode, selectedGame]);

    const changeMode = (nextMode: StatisticsMode) => {
        setError('');
        setMode(nextMode);
    };

    return (
        <div>
            <div className="page-heading">
                <div>
                    <div className="eyebrow">ANALYTICS</div>
                    <h1>Статистика</h1>
                    <p>Результаты турниров и показатели участников</p>
                </div>
            </div>

            <div className="statistics-mode-switch" role="group" aria-label="Режим статистики">
                <button
                    type="button"
                    className={`statistics-mode-button ${mode === 'tournament' ? 'active' : ''}`}
                    onClick={() => changeMode('tournament')}
                >
                    По турниру
                </button>
                <button
                    type="button"
                    className={`statistics-mode-button ${mode === 'game' ? 'active' : ''}`}
                    onClick={() => changeMode('game')}
                >
                    По игре
                </button>
            </div>

            <section className="panel statistics-selector">
                <div>
                    <h2>{mode === 'tournament' ? 'Выбранный турнир' : 'Выбранная игра'}</h2>
                    <p>
                        {mode === 'tournament'
                            ? 'Статистика рассчитывается отдельно для одного турнира'
                            : 'Общая статистика объединяет результаты всех турниров этой игры'}
                    </p>
                </div>

                {mode === 'tournament' ? (
                    <select
                        className="statistics-select"
                        value={selectedTournamentId}
                        onChange={(event) => setSelectedTournamentId(event.target.value)}
                        disabled={loadingList || tournaments.length === 0}
                    >
                        {tournaments.length === 0 && (
                            <option value="">Нет турниров</option>
                        )}
                        {tournaments.map((tournament) => (
                            <option key={tournament.id} value={tournament.id}>
                                {tournament.title} — {tournament.game}
                            </option>
                        ))}
                    </select>
                ) : (
                    <select
                        className="statistics-select"
                        value={selectedGame}
                        onChange={(event) => setSelectedGame(event.target.value)}
                        disabled={loadingList || games.length === 0}
                    >
                        {games.length === 0 && (
                            <option value="">Нет доступных игр</option>
                        )}
                        {games.map((game) => (
                            <option key={game} value={game}>
                                {game}
                            </option>
                        ))}
                    </select>
                )}
            </section>

            {loadingList || loadingStatistics ? (
                <div className="empty-state">Загрузка статистики...</div>
            ) : error ? (
                <div className="bracket-error">{error}</div>
            ) : mode === 'tournament' ? (
                tournamentStatistics ? (
                    <TournamentStatisticsView statistics={tournamentStatistics} />
                ) : (
                    <div className="empty-state">
                        Создай турнир, чтобы увидеть статистику.
                    </div>
                )
            ) : gameStatistics ? (
                <GameStatisticsView statistics={gameStatistics} />
            ) : (
                <div className="empty-state">
                    Для этой игры пока нет турниров.
                </div>
            )}
        </div>
    );
}

function TournamentStatisticsView({
    statistics,
}: {
    statistics: TournamentStatistics;
}) {
    return (
        <>
            <div className="stats-grid">
                <div className="stat-card">
                    <span>Участники</span>
                    <strong>{statistics.summary.totalParticipants}</strong>
                    <small>Вместимость: {statistics.tournament.maxParticipants}</small>
                </div>
                <div className="stat-card">
                    <span>Сыграно матчей</span>
                    <strong>{statistics.summary.matchesPlayed}</strong>
                    <small>Из {statistics.summary.matchesRequired} необходимых</small>
                </div>
                <div className="stat-card">
                    <span>Ожидают проведения</span>
                    <strong>{statistics.summary.matchesPending}</strong>
                    <small>Осталось матчей: {statistics.summary.matchesRemaining}</small>
                </div>
                <div className="stat-card">
                    <span>Завершение турнира</span>
                    <strong>{statistics.summary.completionPercentage}%</strong>
                    <small>Раундов: {statistics.summary.roundsCount}</small>
                </div>
            </div>

            <section className="panel statistics-progress">
                <div className="panel-heading">
                    <div>
                        <h2>Прогресс турнира</h2>
                        <p>{statistics.tournament.title}</p>
                    </div>
                    <strong>{statistics.summary.completionPercentage}%</strong>
                </div>
                <div className="statistics-progress-track">
                    <div style={{ width: `${statistics.summary.completionPercentage}%` }} />
                </div>
                <div className="progress-details">
                    <span>Завершено: {statistics.summary.matchesPlayed}</span>
                    <span>Свободных проходов BYE: {statistics.summary.byeCount}</span>
                </div>
            </section>

            {statistics.summary.champion && (
                <section className="statistics-champion">
                    <div className="champion-icon">🏆</div>
                    <div>
                        <span>ПОБЕДИТЕЛЬ ТУРНИРА</span>
                        <h2>{statistics.summary.champion.name}</h2>
                        <p>{statistics.tournament.title}</p>
                    </div>
                </section>
            )}

            <section className="panel leaderboard">
                <div className="panel-heading">
                    <div>
                        <h2>Рейтинг участников</h2>
                        <p>Победы, поражения и процент побед</p>
                    </div>
                </div>
                <div className="table-scroll">
                    <table>
                        <thead>
                            <tr>
                                <th>Место</th>
                                <th>Участник</th>
                                <th>Победы</th>
                                <th>Поражения</th>
                                <th>Матчи</th>
                                <th>Процент побед</th>
                            </tr>
                        </thead>
                        <tbody>
                            {statistics.participants.map((player, index) => (
                                <tr key={player.id}>
                                    <td><strong>#{index + 1}</strong></td>
                                    <td><strong>{player.name}</strong></td>
                                    <td className="win-value">{player.wins}</td>
                                    <td>{player.losses}</td>
                                    <td>{player.matchesPlayed}</td>
                                    <td>
                                        <WinRate value={player.winPercentage} />
                                    </td>
                                </tr>
                            ))}
                            {statistics.participants.length === 0 && (
                                <tr><td colSpan={6}>У турнира пока нет участников.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </>
    );
}

function GameStatisticsView({ statistics }: { statistics: GameStatistics }) {
    return (
        <>
            <div className="stats-grid">
                <div className="stat-card">
                    <span>Турниры</span>
                    <strong>{statistics.summary.tournamentsCount}</strong>
                    <small>По игре {statistics.game}</small>
                </div>
                <div className="stat-card">
                    <span>Регистрации участников</span>
                    <strong>{statistics.summary.totalRegistrations}</strong>
                    <small>Суммарно во всех турнирах</small>
                </div>
                <div className="stat-card">
                    <span>Уникальные участники</span>
                    <strong>{statistics.summary.uniqueParticipants}</strong>
                    <small>Одинаковые имена объединены</small>
                </div>
                <div className="stat-card">
                    <span>Сыграно матчей</span>
                    <strong>{statistics.summary.matchesPlayed}</strong>
                    <small>Из {statistics.summary.matchesRequired} необходимых</small>
                </div>
            </div>

            <section className="panel statistics-progress">
                <div className="panel-heading">
                    <div>
                        <h2>Общий прогресс по игре</h2>
                        <p>Суммарные результаты всех турниров {statistics.game}</p>
                    </div>
                    <strong>{statistics.summary.completionPercentage}%</strong>
                </div>
                <div className="statistics-progress-track">
                    <div style={{ width: `${statistics.summary.completionPercentage}%` }} />
                </div>
                <div className="progress-details">
                    <span>Завершено матчей: {statistics.summary.matchesPlayed}</span>
                    <span>Ожидают проведения: {statistics.summary.matchesPending}</span>
                    <span>Свободных проходов BYE: {statistics.summary.byeCount}</span>
                </div>
            </section>

            <section className="panel leaderboard">
                <div className="panel-heading">
                    <div>
                        <h2>Общий рейтинг участников</h2>
                        <p>Результаты участников во всех турнирах выбранной игры</p>
                    </div>
                </div>
                <div className="table-scroll">
                    <table>
                        <thead>
                            <tr>
                                <th>Место</th>
                                <th>Участник</th>
                                <th>Турниры</th>
                                <th>Победы</th>
                                <th>Поражения</th>
                                <th>Матчи</th>
                                <th>Процент побед</th>
                            </tr>
                        </thead>
                        <tbody>
                            {statistics.participants.map((player, index) => (
                                <tr key={player.name.toLowerCase()}>
                                    <td><strong>#{index + 1}</strong></td>
                                    <td><strong>{player.name}</strong></td>
                                    <td>{player.participations}</td>
                                    <td className="win-value">{player.wins}</td>
                                    <td>{player.losses}</td>
                                    <td>{player.matchesPlayed}</td>
                                    <td><WinRate value={player.winPercentage} /></td>
                                </tr>
                            ))}
                            {statistics.participants.length === 0 && (
                                <tr><td colSpan={7}>В турнирах этой игры пока нет участников.</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </section>
        </>
    );
}

function WinRate({ value }: { value: number }) {
    return (
        <div className="win-rate">
            <div className="rate-track">
                <div style={{ width: `${value}%` }} />
            </div>
            <strong>{value}%</strong>
        </div>
    );
}
