import type { Participant, BracketMatch } from '../../types';

interface Props {
    match: BracketMatch;
    roundNumber: number;
    players: Participant[];
    working: boolean;
    dateDraft: string | undefined;
    getSlotValue: (match: BracketMatch, slot: 1 | 2) => string;
    onSlotChange: (
        match: BracketMatch,
        slot: 1 | 2,
        value: string
    ) => void;
    onDateDraftChange: (matchId: number, value: string) => void;
    onSaveDate: (match: BracketMatch) => void;
    onWinner: (
        match: BracketMatch,
        winnerId: number,
        name: string
    ) => void;
}

export default function MatchCard({
    match,
    roundNumber,
    players,
    working,
    dateDraft,
    getSlotValue,
    onSlotChange,
    onDateDraftChange,
    onSaveDate,
    onWinner,
}: Props) {
    return (
        <div className="match-card" key={match.id}>
            <div className="match-number">
                MATCH {roundNumber}.{match.matchNumber}
            </div>

            <div className="match-editor">
                {[1, 2].map((slot) => {
                    const typedSlot = slot as 1 | 2;

                    return (
                        <label className="match-slot-label" key={slot}>
                            Участник {slot}
                            <select
                                className="match-player-select"
                                value={getSlotValue(match, typedSlot)}
                                disabled={working}
                                onChange={(event) =>
                                    onSlotChange(match, typedSlot, event.target.value)
                                }
                            >
                                <option value="__auto__">Автоматически</option>
                                <option value="">Пустое место</option>
                                {players.map((player) => (
                                    <option key={player.id} value={String(player.id)}>
                                        {player.name}
                                    </option>
                                ))}
                            </select>
                        </label>
                    );
                })}
            </div>

            <div className="match-date-editor">
                <label>
                    Дата и время
                    <input
                        type="datetime-local"
                        className="match-date-input"
                        value={dateDraft ?? match.matchDate ?? ''}
                        disabled={working}
                        onChange={(event) =>
                            onDateDraftChange(match.id, event.target.value)
                        }
                    />
                </label>

                {dateDraft !== undefined && (
                    <button
                        type="button"
                        className="save-date-button"
                        disabled={working}
                        onClick={() => onSaveDate(match)}
                    >
                        Сохранить дату
                    </button>
                )}
            </div>

            <div className="match-result">
                {match.status === 'bye' && match.winner ? (
                    <div className="bye-result">
                        BYE — проходит: {match.winner.name}
                    </div>
                ) : match.participant1 && match.participant2 ? (
                    <>
                        <div className="winner-caption">Выбрать победителя:</div>
                        <div className="winner-options">
                            {[match.participant1, match.participant2].map((player) => (
                                <div className="winner-option" key={player.id}>
                                    <span>{player.name}</span>
                                    <button
                                        type="button"
                                        className={
                                            match.winner?.id === player.id
                                                ? 'winner-select-button selected-winner'
                                                : 'winner-select-button'
                                        }
                                        disabled={working}
                                        onClick={() => onWinner(match, player.id, player.name)}
                                    >
                                        {match.winner?.id === player.id
                                            ? '✓ Победитель'
                                            : 'Победил'}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </>
                ) : (
                    <div className="match-status">
                        {match.status === 'empty'
                            ? 'Ожидает распределения участников'
                            : 'Ожидает соперника'}
                    </div>
                )}
            </div>
        </div>
    );
}
