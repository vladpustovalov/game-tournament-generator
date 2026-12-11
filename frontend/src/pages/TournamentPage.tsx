import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';

import type { Tournament, BracketData, BracketMatch } from '../types';
import {
    getBracket,
    generateBracket,
    updateMatchParticipant,
    updateMatchDate,
    setMatchWinner,
} from '../services/api';
import '../styles/TournamentPage.css';
import BracketPanel from '../components/tournament/BracketPanel';
import ParticipantsPanel from '../components/tournament/ParticipantsPanel';

interface Props {
    tournaments: Tournament[];
    onAddParticipant: (tournamentId: string, name: string) => Promise<void>;
    onDeleteParticipant: (tournamentId: string, participantId: number) => Promise<void>;
    onReorderParticipants?: (tournamentId: string, participantIds: number[]) => Promise<void>;
}

const emptyBracket: BracketData = {
    bracketSize: 0,
    rounds: [],
};

export default function TournamentPage({
    tournaments,
    onAddParticipant,
    onDeleteParticipant,
}: Props) {
    const { id } = useParams();
    const tournament = tournaments.find((item) => item.id === id);
    const tournamentId = tournament?.id ?? '';

    const [bracket, setBracket] = useState<BracketData>(emptyBracket);
    const [bracketLoading, setBracketLoading] = useState(false);
    const [bracketError, setBracketError] = useState('');
    const [generating, setGenerating] = useState(false);
    const [workingMatchId, setWorkingMatchId] = useState<number | null>(null);
    const [dateDrafts, setDateDrafts] = useState<Record<number, string>>({});

    const participantOrderKey =
        tournament?.participants.map((participant) => participant.id).join(',') ?? '';

    useEffect(() => {
        if (!tournamentId) {
            setBracket(emptyBracket);
            return;
        }

        let cancelled = false;
        setBracketLoading(true);
        setBracketError('');

        getBracket(tournamentId)
            .then((data) => {
                if (!cancelled) setBracket(data);
            })
            .catch((error) => {
                if (!cancelled) {
                    setBracketError(
                        error instanceof Error ? error.message : 'Ошибка загрузки сетки'
                    );
                }
            })
            .finally(() => {
                if (!cancelled) setBracketLoading(false);
            });

        return () => {
            cancelled = true;
        };
    }, [tournamentId, participantOrderKey]);

    if (!tournament || !tournamentId) {
        return (
            <div className="empty-state">
                Турнир не найден. <Link to="/">Вернуться на главную</Link>
            </div>
        );
    }

    const players = tournament.participants;

    function getSlotValue(match: BracketMatch, slot: 1 | 2) {
        const player = slot === 1 ? match.participant1 : match.participant2;
        const manual = slot === 1
            ? match.participant1Manual
            : match.participant2Manual;

        if (player) return String(player.id);
        return manual ? '' : '__auto__';
    }

    async function handleSlotChange(
        match: BracketMatch,
        slot: 1 | 2,
        value: string
    ) {
        const manual = value !== '__auto__';
        const participantId = value === '' || value === '__auto__' ? null : Number(value);

        setWorkingMatchId(match.id);
        try {
            const updated = await updateMatchParticipant(
                match.id,
                slot,
                participantId,
                manual
            );
            setBracket(updated);
        } catch (error) {
            window.alert(
                error instanceof Error ? error.message : 'Ошибка изменения участника'
            );
        } finally {
            setWorkingMatchId(null);
        }
    }

    async function handleSaveDate(match: BracketMatch) {
        const date = dateDrafts[match.id] ?? match.matchDate ?? '';
        if (date === (match.matchDate ?? '')) return;

        setWorkingMatchId(match.id);
        try {
            const updated = await updateMatchDate(match.id, date || null);
            setBracket(updated);
            setDateDrafts((previous) => {
                const next = { ...previous };
                delete next[match.id];
                return next;
            });
        } catch (error) {
            window.alert(
                error instanceof Error ? error.message : 'Ошибка сохранения даты'
            );
        } finally {
            setWorkingMatchId(null);
        }
    }

    async function handleWinner(match: BracketMatch, winnerId: number, name: string) {
        if (workingMatchId !== null) return;

        if (
            match.winner &&
            match.winner.id !== winnerId &&
            !window.confirm(
                `Изменить победителя на ${name}? Результаты последующих раундов будут пересчитаны.`
            )
        ) {
            return;
        }

        setWorkingMatchId(match.id);
        try {
            const updated = await setMatchWinner(match.id, winnerId);
            setBracket(updated);
        } catch (error) {
            window.alert(
                error instanceof Error ? error.message : 'Ошибка сохранения победителя'
            );
        } finally {
            setWorkingMatchId(null);
        }
    }

    async function handleGenerateBracket() {
        if (players.length < 2 || generating) return;

        if (
            bracket.rounds.length > 0 &&
            !window.confirm(
                'Пересоздать сетку? Все текущие назначения и даты матчей будут сброшены.'
            )
        ) {
            return;
        }

        setGenerating(true);
        setBracketError('');
        try {
            const result = await generateBracket(tournamentId);
            setBracket(result);
            setDateDrafts({});
        } catch (error) {
            setBracketError(
                error instanceof Error ? error.message : 'Ошибка генерации сетки'
            );
        } finally {
            setGenerating(false);
        }
    }

    return (
        <div>
            <Link to="/" className="back-link">
                ← Все турниры
            </Link>

            <div className="page-heading tournament-heading">
                <div>
                    <div className="eyebrow">{tournament.game}</div>
                    <h1>{tournament.title}</h1>
                    <p>Турнирная сетка и список участников</p>
                </div>
                <span className={`status ${
                    tournament.status === 'Завершён'
                        ? 'status-done'
                        : tournament.status === 'В процессе'
                            ? 'status-active'
                            : 'status-planned'
                }`}>
                    {tournament.status}
                </span>
            </div>

            <div className="detail-grid">
                <BracketPanel
                    players={players}
                    maxParticipants={tournament.maxParticipants}
                    bracket={bracket}
                    bracketLoading={bracketLoading}
                    bracketError={bracketError}
                    generating={generating}
                    workingMatchId={workingMatchId}
                    dateDrafts={dateDrafts}
                    onGenerate={handleGenerateBracket}
                    getSlotValue={getSlotValue}
                    onSlotChange={handleSlotChange}
                    onDateDraftChange={(matchId, value) =>
                        setDateDrafts((previous) => ({ ...previous, [matchId]: value }))
                    }
                    onSaveDate={handleSaveDate}
                    onWinner={handleWinner}
                />

                <ParticipantsPanel
                    tournamentId={tournamentId}
                    participants={players}
                    maxParticipants={tournament.maxParticipants}
                    onAddParticipant={onAddParticipant}
                    onDeleteParticipant={onDeleteParticipant}
                />
            </div>
        </div>
    );
}
