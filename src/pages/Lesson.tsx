import { useState } from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { digits, fill, useApp } from '../app';
import { Noted } from '../components/Bits';
import { LESSONS, type Lesson } from '../content/lessons';
import { SIGNS } from '../content/signs';

export function LessonPage({ lesson }: { lesson: Lesson }) {
  const { t, say, lang, finish } = useApp();
  const l = t.learn;
  const [chosen, setChosen] = useState<number | null>(null);
  const next = LESSONS[LESSONS.indexOf(lesson) + 1];
  const answer = chosen === null ? null : lesson.check.options[chosen];
  const choose = (i: number) => {
    setChosen(i);
    if (lesson.check.options[i].right) finish(lesson.id);
  };
  return (
    <article className="wrap pt-6 pb-20 lg:pt-10">
      <a href="#learn" className="link link-row"><ArrowLeft size={18} aria-hidden="true" />{l.back}</a>
      <header className="mt-6 max-w-[760px]">
        <h1 tabIndex={-1} className="text-page">{say(lesson.title)}</h1>
        <p className="lead mt-3">{say(lesson.summary)}</p>
        <p className="mt-3 text-sm text-quiet">{fill(l.minutes, { n: digits(lesson.minutes, lang) })}</p>
      </header>

      <div className="mt-10 grid gap-12 lg:mt-14 lg:grid-cols-[minmax(0,1fr)_340px] lg:gap-20">
        <div className="max-w-[68ch]">
          <figure className="mb-10 bg-mist p-5 sm:p-7">
            <figcaption className="mb-4 text-sm font-semibold text-navy">{l.example}</figcaption>
            <Noted note={say(lesson.example.note)}>
              <p className="msg relative z-1" lang="ne-Latn"><span className="mark">{lesson.example.line}</span></p>
              {lang === 'en' && <p className="mt-2 text-sm text-quiet">“{lesson.example.translation}”</p>}
            </Noted>
          </figure>
          {lesson.sections.map((s) => (
            <section key={s.heading.en} className="mb-9">
              <h2 className="text-[1.5rem]">{say(s.heading)}</h2>
              <p className="mt-2 text-lg leading-[1.7]">{say(s.body)}</p>
            </section>
          ))}

          <section className="mt-14 border-t-2 border-navy pt-6" aria-labelledby="quick">
            <h2 id="quick" className="text-[1.5rem]">{l.check}</h2>
            <p className="mt-2 text-lg" id="question">{say(lesson.check.question)}</p>
            <div className="mt-5" role="radiogroup" aria-labelledby="question">
              {lesson.check.options.map((o, i) => (
                <label key={i} className="option">
                  <input type="radio" name="answer" checked={chosen === i} onChange={() => choose(i)} />
                  <span>{say(o.text)}</span>
                </label>
              ))}
            </div>
            <div role="status" className="mt-5 min-h-20">
              {answer && (
                <div className={`border-l-[3px] pl-4 ${answer.right ? 'border-teal' : 'border-red'}`}>
                  <p className="font-semibold text-navy">{answer.right ? l.right : l.notQuite}</p>
                  <p>{say(answer.note)}{!answer.right && ` ${l.tryAgain}`}</p>
                </div>
              )}
            </div>
            <a href={next ? `#learn-${next.id}` : '#practice'} className={`btn mt-4 ${answer?.right ? 'btn-main' : 'btn-line'}`}>
              {next ? `${l.next}: ${say(next.title)}` : l.toPractice}<ArrowRight size={18} aria-hidden="true" />
            </a>
          </section>
        </div>
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="text-h3">{l.signsHere}</h2>
          <ul className="rows mt-3">
            {lesson.signs.map((id) => (
              <li key={id} className="py-4">
                <p className="font-semibold text-navy">{say(SIGNS[id].name)}</p>
                <p className="mt-0.5 text-sm">{say(SIGNS[id].what)}</p>
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </article>
  );
}
