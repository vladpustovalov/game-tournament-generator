import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Participant } from '../../types';

interface Props {
    tournamentId: string;
    participants: Participant[];
    maxParticipants: number;
    onAddParticipant: (tournamentId: string, name: string) => Promise<void>;
    onDeleteParticipant: (tournamentId: string, participantId: number) => Promise<void>;
}

export default function ParticipantsPanel({
    tournamentId,
    participants,
    maxParticipants,
    onAddParticipant,
    onDeleteParticipant,
}: Props) {
    const [participantName, setParticipantName] = useState('');
    const [saving, setSaving] = useState(false);
    const isFull = participants.length >= maxParticipants;

    async function handleAdd(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const name = participantName.trim();

        if (!name || saving || isFull) return;

        setSaving(true);
        try {
            await onAddParticipant(tournamentId, name);
            setParticipantName('');
        } catch {
            // Ошибка отображается в App.tsx.
        } finally {
            setSaving(false);
        }
    }

    async function handleRemove(participantId: number, name: string) {
        if (!window.confirm(`Удалить участника "${name}"?`)) return;

        try {
            await onDeleteParticipant(tournamentId, participantId);
        } catch {
            // Ошибка отображается в App.tsx.
        }
    }

    return (
        <aside className="panel participants-panel">
            <div className="panel-heading">
                <div>
                    <h2>Участники</h2>
                    <p>Список игроков турнира</p>
                </div>
                <strong>
                    {participants.length}/{maxParticipants}
                </strong>
            </div>

            <form className="participant-add-form" onSubmit={handleAdd}>
                <input
                    className="participant-input"
                    type="text"
                    placeholder="Имя нового игрока"
                    value={participantName}
                    onChange={(event) => setParticipantName(event.target.value)}
                    maxLength={40}
                    disabled={isFull || saving}
                />
                <button
                    type="submit"
                    className="primary-button participant-add-button"
                    disabled={isFull || saving || !participantName.trim()}
                >
                    {saving ? 'Добавление...' : '+ Добавить'}
                </button>
            </form>

            {isFull && (
                <p className="capacity-message">
                    Турнир заполнен. Достигнут лимит участников.
                </p>
            )}

            <div className="participant-list">
                {participants.map((participant, index) => (
                    <div className="participant-item" key={participant.id}>
                        <span className="participant-avatar">{index + 1}</span>
                        <span className="participant-name">{participant.name}</span>
                        <button
                            type="button"
                            className="participant-remove"
                            title={`Удалить ${participant.name}`}
                            onClick={() => handleRemove(participant.id, participant.name)}
                        >
                            ×
                        </button>
                    </div>
                ))}

                {participants.length === 0 && (
                    <div className="participants-empty">
                        Пока нет участников. Добавь первого игрока!
                    </div>
                )}
            </div>
        </aside>
    );
}
