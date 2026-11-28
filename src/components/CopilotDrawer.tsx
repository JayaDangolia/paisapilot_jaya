import React, { useState } from 'react';
import { ArrowRight, Bot, Send } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { answerCopilotQuestion, CopilotAnswer } from '../engines/copilotEngine';
import { BottomSheet } from './BottomSheet';

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  result?: CopilotAnswer;
}

const SUGGESTED_PROMPTS = [
  'How much can I spend today?',
  'Can I afford this purchase?',
  'Which payment method saves the most?',
  'How much did I spend offline?',
  'Where did I overspend?',
  'How can I reduce my monthly expenses?',
];

export const CopilotDrawer: React.FC<{
  open: boolean;
  onClose: () => void;
}> = ({ open, onClose }) => {
  const navigate = useNavigate();
  const {
    state,
    budgetOverview,
    basketOptimisation,
    realisedSavingsThisMonth,
  } = useApp();

  const [input, setInput] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>(() => [
    {
      id: 'init',
      role: 'assistant',
      text: `Hello ${state.profile.name.split(' ')[0]}. I use your live PaisaPilot budgets, basket totals, and offer rules to answer questions accurately.`,
      result: answerCopilotQuestion('overview', {
        profile: state.profile,
        budget: budgetOverview,
        recommendedBasket: basketOptimisation.recommended,
        transactions: state.transactions,
        goals: state.goals,
        realisedSavingsThisMonth,
      }),
    },
  ]);

  const ask = (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed) return;
    const normalized =
      trimmed.toLowerCase() === 'how can i save more this month?'
        ? 'How can I reduce my monthly grocery expenses?'
        : trimmed;
    const answer = answerCopilotQuestion(normalized, {
      profile: state.profile,
      budget: budgetOverview,
      recommendedBasket: basketOptimisation.recommended,
      transactions: state.transactions,
      goals: state.goals,
      realisedSavingsThisMonth,
    });

    setTurns((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: trimmed },
      { id: `a-${Date.now() + 1}`, role: 'assistant', text: answer.answer, result: answer },
    ]);
    setInput('');
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="PaisaPilot Copilot"
      subtitle="Demo financial assistant • Deterministic calculations on live state"
    >
      <div className="flex flex-col gap-3">
        <div className="space-y-3 max-h-[44dvh] overflow-y-auto pr-0.5">
          {turns.map((turn) => (
            <div
              key={turn.id}
              className={`flex ${turn.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-3.5 py-3 text-xs sm:text-sm leading-relaxed ${
                  turn.role === 'user'
                    ? 'bg-[#103E32] text-white'
                    : 'bg-white border border-[#E2E6DF] text-[#17231D]'
                }`}
              >
                {turn.role === 'assistant' && (
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#103E32] mb-1">
                    <Bot className="w-3 h-3" /> Demo Copilot
                  </div>
                )}
                <p>{turn.text}</p>
                {turn.result?.highlights && turn.result.highlights.length > 0 && (
                  <div className="mt-2.5 pt-2 border-t border-[#E2E6DF] grid grid-cols-3 gap-1.5">
                    {turn.result.highlights.map((h) => (
                      <div key={h.label} className="bg-[#F8F6F0] rounded-lg p-2">
                        <div className="text-[10px] text-[#68746D] leading-tight">{h.label}</div>
                        <div className="text-xs font-semibold text-[#103E32] tabular-nums mt-0.5">
                          {h.value}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                {turn.result?.actionLabel && turn.result?.actionRoute && (
                  <button
                    onClick={() => {
                      onClose();
                      navigate(turn.result!.actionRoute!);
                    }}
                    className="mt-2.5 inline-flex items-center gap-1.5 text-xs font-semibold text-[#103E32] hover:underline min-h-[36px]"
                  >
                    {turn.result.actionLabel}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Quick prompts */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {SUGGESTED_PROMPTS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => ask(p)}
              className="shrink-0 min-h-[36px] text-xs px-3 py-1.5 rounded-xl bg-[#E6EFE3] text-[#103E32] font-medium hover:bg-[#d7e6d3] transition-colors"
            >
              {p}
            </button>
          ))}
        </div>

        {/* Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            ask(input);
          }}
          className="flex items-center gap-2 pt-1"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about daily spend, basket, or SIP..."
            className="flex-1 min-h-[44px] bg-white border border-[#E2E6DF] rounded-xl px-3.5 py-2 text-sm text-[#17231D] placeholder:text-[#68746D] focus:outline-none focus:border-[#103E32]"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl bg-[#103E32] text-white disabled:opacity-40 hover:bg-[#082D23] transition-colors"
            aria-label="Send message"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </BottomSheet>
  );
};
