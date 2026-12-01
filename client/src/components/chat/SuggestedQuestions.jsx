const SUGGESTED_QUESTIONS = [
  'What wireless headphones do you sell?',
  'What is your return policy?',
  'Where is my order ORD-2024-001?',
  'What are your shipping charges?',
];

export default function SuggestedQuestions({ onSelect }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 w-full max-w-lg">
      {SUGGESTED_QUESTIONS.map((q) => (
        <button
          key={q}
          type="button"
          onClick={() => onSelect(q)}
          className="text-left rounded-md border border-slate-200 bg-white px-3 py-2.5 text-[13px] text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors"
        >
          {q}
        </button>
      ))}
    </div>
  );
}
