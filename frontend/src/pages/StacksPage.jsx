import React, { useState } from 'react';
import { Undo2, Redo2 } from 'lucide-react';
import { DsaHeader, WhereUsedCard, ComplexityPanel, CodePanel } from '../components/DsaWidgets';
import { checkBalancedBrackets } from '../utils/dsaCore';

const STACK_CODE = `function checkBalancedBrackets(expr) {
  const stack = new ArrayStack();
  const pairs = { ')': '(', ']': '[', '}': '{' };
  for (const ch of expr) {
    if ('([{'.includes(ch)) stack.push(ch);
    else if (')]}'.includes(ch)) {
      if (stack.pop() !== pairs[ch]) return false;
    }
  }
  return stack.isEmpty();
}`;

export default function StacksPage({ undoStack, redoStack, onUndo, onRedo }) {
  const [expr, setExpr] = useState('{SET,[90,90,(45)]}');
  const bracketRes = checkBalancedBrackets(expr);

  return (
    <div className="space-y-3">
      <DsaHeader
        title="Stacks (LIFO) — Live Undo/Redo & Bracket Checker"
        subtitle="Real joint-move Undo/Redo stacks plus balanced-bracket expression parser"
        badge="LIVE IN ROBOT CODE"
      />
      <WhereUsedCard text="App.jsx & Manual Control push every joint change onto undoStack (LIFO) and pop into redoStack on Undo." />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-200">
              Live Undo / Redo Stacks
            </span>
            <div className="flex gap-2">
              <button onClick={onUndo} disabled={!undoStack.length} className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#15221E] border border-[#34D399]/30 text-xs text-[#34D399] disabled:opacity-40">
                <Undo2 className="w-3.5 h-3.5" /> Undo ({undoStack.length})
              </button>
              <button onClick={onRedo} disabled={!redoStack.length} className="flex items-center gap-1 px-2.5 py-1 rounded bg-[#151921] border border-[#1F242D] text-xs text-[#22D3EE] disabled:opacity-40">
                <Redo2 className="w-3.5 h-3.5" /> Redo ({redoStack.length})
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 font-mono-num text-[11px]">
            <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D] max-h-48 overflow-y-auto space-y-1">
              <div className="text-slate-400">UNDO STACK (TOP FIRST)</div>
              {undoStack.length === 0 ? <div className="text-slate-600">Empty — move any slider</div> :
                [...undoStack].reverse().slice(0, 8).map((s, i) => (
                  <div key={i} className="text-[#34D399]">W:{s.waist} S:{s.shoulder} E:{s.elbow}</div>
                ))}
            </div>
            <div className="p-2.5 rounded bg-[#090B0E] border border-[#1F242D] max-h-48 overflow-y-auto space-y-1">
              <div className="text-slate-400">REDO STACK (TOP FIRST)</div>
              {redoStack.length === 0 ? <div className="text-slate-600">Empty</div> :
                [...redoStack].reverse().slice(0, 8).map((s, i) => (
                  <div key={i} className="text-[#22D3EE]">W:{s.waist} S:{s.shoulder} E:{s.elbow}</div>
                ))}
            </div>
          </div>
        </div>

        {/* Balanced Brackets */}
        <div className="bg-[#11141A] border border-[#1F242D] rounded-lg p-4 space-y-3">
          <div className="text-xs font-semibold uppercase tracking-wider text-slate-200">
            Balanced-Bracket Checker
          </div>
          <input
            type="text"
            value={expr}
            onChange={(e) => setExpr(e.target.value)}
            className="w-full bg-[#090B0E] border border-[#1F242D] rounded px-3 py-2 text-xs font-mono-num text-slate-200"
          />
          <div className={`px-3 py-1.5 rounded text-xs font-mono-num border ${
            bracketRes.balanced ? 'bg-[#15221E] border-[#34D399]/40 text-[#34D399]' : 'bg-[#1F1518] border-red-500/40 text-red-400'
          }`}>
            {bracketRes.balanced ? 'BALANCED EXPRESSION' : 'UNBALANCED / MISMATCH'}
          </div>
          <div className="max-h-32 overflow-y-auto text-[11px] font-mono-num space-y-0.5 text-slate-400">
            {bracketRes.steps.map((st, idx) => (
              <div key={idx}>[{st.i}] {st.action} → stack: [{st.stack.join(' ')}]</div>
            ))}
          </div>
        </div>
      </div>

      <ComplexityPanel
        rows={[
          { op: 'push() / pop() / peek()', best: 'O(1)', avg: 'O(1)', worst: 'O(1)', space: 'O(n)' },
          { op: 'Balanced Brackets', best: 'O(n)', avg: 'O(n)', worst: 'O(n)', space: 'O(n)' },
        ]}
      />
      <CodePanel code={STACK_CODE} />
    </div>
  );
}
