import type { Participant, BracketData, BracketMatch } from '../../types';
import MatchCard from './MatchCard';
import '../../styles/Bracket.css';

interface Props {
    players: Participant[];
    maxParticipants: number;
    bracket: BracketData;
    bracketLoading: boolean;
    bracketError: string;
    generating: boolean;
    workingMatchId: number | null;
    dateDrafts: Record<number, string>;
    onGenerate: () => void;
    getSlotValue: (match: BracketMatch, slot: 1 | 2) => string;
    onSlotChange: (match: BracketMatch, slot: 1 | 2, value: string) => void;
    onDateDraftChange: (matchId: number, value: string) => void;
    onSaveDate: (match: BracketMatch) => void;
    onWinner: (match: BracketMatch, winnerId: number, name: string) => void;
}

export default function BracketPanel({
    players,
    maxParticipants,
    bracket,
    bracketLoading,
    bracketError,
    generating,
    workingMatchId,
    dateDrafts,
    onGenerate,
    getSlotValue,
    onSlotChange,
    onDateDraftChange,
    onSaveDate,
    onWinner,
}: Props) {
    const bracketHeight = Math.max(1, bracket.rounds[0]?.matches.length ?? 1) * 230;

    return (
        <section className="panel bracket-panel">
            <div className="panel-heading">
                <div>
                    <h2>Турнирная сетка</h2>
                    <p>Формат: Single Elimination</p>
                </div>

                <div className="bracket-header-actions">
                    <span className="game-label">
                        {players.length}/{maxParticipants} игроков
                    </span>
                    <button
                        className="primary-button generate-bracket-button"
                        onClick={onGenerate}
                        disabled={players.length < 2 || generating || bracketLoading}
                    >
                        {generating
                            ? 'Генерация...'
                            : bracket.rounds.length > 0
                                ? 'Пересоздать сетку'
                                : 'Сгенерировать сетку'}
                    </button>
                </div>
            </div>

            {bracketLoading ? (
                <div className="bracket-empty">Загрузка турнирной сетки...</div>
            ) : bracketError ? (
                <div className="bracket-error">{bracketError}</div>
            ) : bracket.rounds.length > 0 ? (
                <div className="bracket-scroll">
                    <div
                        className="bracket-rounds"
                        style={{ minHeight: `${bracketHeight}px` }}
                    >
                        {bracket.rounds.map((round) => (
                            <div className="bracket-round" key={round.roundNumber}>
                                <h3>{round.title}</h3>
                                <div className="matches-list">
                                    {round.matches.map((match) => (
                                        <MatchCard
                                            key={match.id}
                                            match={match}
                                            roundNumber={round.roundNumber}
                                            players={players}
                                            working={workingMatchId === match.id}
                                            dateDraft={dateDrafts[match.id]}
                                            getSlotValue={getSlotValue}
                                            onSlotChange={onSlotChange}
                                            onDateDraftChange={onDateDraftChange}
                                            onSaveDate={onSaveDate}
                                            onWinner={onWinner}
                                        />
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            ) : (
                <div className="bracket-empty">
                    {players.length < 2
                        ? 'Добавь минимум двух участников, чтобы создать сетку.'
                        : 'Участники готовы! Нажми «Сгенерировать сетку».'}
                </div>
            )}
        </section>
    );
}
