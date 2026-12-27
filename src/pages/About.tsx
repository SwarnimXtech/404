import { ArrowRight } from 'lucide-react';
import { useApp } from '../app';
import { Why } from '../components/Why';
import { ACCURACY } from '../content/toolkit';

export function About() {
  const { t, say } = useApp();
  return (
    <>
    <div className="wrap band">
      <h1 tabIndex={-1} className="text-page">{t.about.title}</h1>
      <p className="lead mt-4">{t.about.intro}</p>
      <dl className="rows mt-12">
        {t.about.sections.map((s) => (
          <div key={s.title} className="grid gap-2 py-7 md:grid-cols-[minmax(0,0.45fr)_minmax(0,1fr)] md:gap-12">
            <dt className="font-head text-h3 font-bold tracking-tight text-navy">{s.title}</dt>
            <dd className="max-w-[68ch]">{s.body}</dd>
          </div>
        ))}
      </dl>
      <a href="#accuracy" className="link link-row mt-6">{say(ACCURACY.title)} <ArrowRight size={18} aria-hidden="true" /></a>
    </div>
    <Why />
    </>
  );
}
