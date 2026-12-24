import React, { useState } from 'react';

/**
 * Private preview layout for the overview route (D-029). It holds no copy of its own:
 * every sentence and label comes from the validated packet, and the public app has no packet.
 */
export const speak = (packet, lang) => (slot) => packet.text[slot][lang === 'vi' ? 'vi' : 'en'];

const STEPS = [['announced', 'known'], ['status', 'open'], ['window', 'waiting']];
const IMPACTS = ['services', 'vote', 'funds'];
const QUESTIONS = ['ask.q1', 'ask.q2', 'ask.q3'];

export default function PrivateOverview({ packet, say, formatOverviewText, onOpenDeep, onNavigateTab }) {
  const [status, setStatus] = useState('ask.note');
  const copy = async () => {
    const message = [say('ask.intro'), ...QUESTIONS.map((q, i) => `${i + 1}. ${say(q)}`)].join('\n');
    try {
      await navigator.clipboard.writeText(message);
      setStatus('ask.copied');
    } catch {
      setStatus('ask.failed');
    }
  };
  return (
    <>
      <header className="rx-hero" data-testid="overview-brief">
        <h1 data-testid="hero-heading">{say('page.title')}</h1>
        <p className="rx-hero-draft">{say('page.draft')}</p>
        <p className="rx-hero-question">{say('brief.question')}</p>
        <p className="rx-hero-lead">{say('brief.lead')}</p>
        <ol className="rx-track" data-testid="overview-track">
          {STEPS.map(([id, state]) => (
            <li key={id} data-state={state}>
              <b>{say(`step.${id}.label`)}</b>
              <strong>{say(`step.${id}.title`)}</strong>
              <span>{say(`step.${id}.note`)}</span>
            </li>
          ))}
        </ol>
        <p className="rx-hero-note">
          {formatOverviewText(say('page.asOf'))}{' '}
          <button type="button" onClick={() => onNavigateTab('roadmap')}>{say('page.timeline')}</button>
        </p>
      </header>

      <section aria-labelledby="rx-impact">
        <h2 id="rx-impact">{say('impact.heading')}</h2>
        <ul className="rx-impact" data-testid="overview-impact">
          {IMPACTS.map((id) => (
            <li key={id}>
              <h3>{say(`impact.${id}.title`)}</h3>
              <p>{say(`impact.${id}.text`)}</p>
              <p className="rx-impact-limit">{say(`impact.${id}.limit`)}</p>
              <button type="button" onClick={() => onOpenDeep(packet.codes[`impact.${id}.source`])}>
                {say('impact.sourceLabel')}: {say(`impact.${id}.source`)}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="rx-ask" aria-labelledby="rx-ask" data-testid="overview-ask">
        <h2 id="rx-ask">{say('ask.heading')}</h2>
        <ol>{QUESTIONS.map((q) => <li key={q}>{say(q)}</li>)}</ol>
        <div className="rx-ask-cta">
          <button type="button" className="btn btn-primary" onClick={copy}>{say('ask.button')}</button>
          <p role="status">{say(status)}</p>
        </div>
      </section>
    </>
  );
}
