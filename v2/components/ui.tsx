import { ArrowUp, ArrowUpRight, Sparkles } from 'lucide-react';
import type { FormEvent, ReactNode } from 'react';

export function Panel({ title, icon, className = '', children, extra }: { title: string; icon?: ReactNode; className?: string; children: ReactNode; extra?: ReactNode }) {
  return <section className={'panel ' + className}><header className="panel-head"><span>{icon && <span className="icon-tile">{icon}</span>}<h2>{title}</h2></span>{extra}</header>{children}</section>;
}

export function Action({ children, onClick, primary = false }: { children: ReactNode; onClick: () => void; primary?: boolean }) {
  return <button type="button" className={primary ? 'button primary' : 'button'} onClick={onClick}>{children}</button>;
}

export function TextBar({ label, placeholder, submit, command = false }: { label: string; placeholder: string; submit: (text: string) => void; command?: boolean }) {
  function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const text = String(new FormData(form).get('message')).trim();
    if (text) { submit(text); form.reset(); }
  }
  return <form className={'textbar' + (command ? ' command' : '')} onSubmit={send}>
    {command && <Sparkles size={17} />}<input name="message" aria-label={label} placeholder={placeholder} required maxLength={500} />
    <button aria-label="보내기" type="submit">{command ? <ArrowUpRight size={19}/> : <ArrowUp size={18}/>}</button>
  </form>;
}

export function Trend({ variant = 0 }: { variant?: number }) {
  const shapes = ['0,51 30,44 60,47 90,32 120,36 150,21 180,17 220,2', '0,51 30,48 60,50 90,37 120,38 150,24 180,14 220,7'];
  return <svg className="trend" viewBox="0 0 220 62" role="img" aria-label="샘플 수익은 증가 추세">
    <polygon points={'0,62 '+shapes[variant]+' 220,62'} fill="currentColor" opacity=".12" />
    <polyline points={shapes[variant]} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round"/>
  </svg>;
}
