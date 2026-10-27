import {
  createTournamentAction,
  joinTournamentAction,
  startTournamentAction,
  submitAnswerAction,
  advanceQuestionAction,
} from './actions';
import { ITournamentEngine } from './types';

export const tournamentEngine: ITournamentEngine = {
  createTournament: createTournamentAction,
  joinTournament: joinTournamentAction,
  startTournament: startTournamentAction,
  submitAnswer: submitAnswerAction,
  advanceQuestion: advanceQuestionAction,
};
