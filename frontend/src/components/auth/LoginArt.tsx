import { Check, CircleCheckBig, ListChecks } from 'lucide-react'

export function LoginArt() {
  return <section className="art" aria-hidden="true">
    <div className="orbits">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ inset: i * 15 }}/>)}</div>
    <div className="paper-stack">
      <div className="paper"><div className="art-icon"><ListChecks size={28}/></div>
        <div className="art-lines"><i/><i/></div>
        <div className="art-progress"><i/></div>
        <div className="art-avatars"><b>A</b><b>B</b><b>M</b></div>
      </div>
      <div className="flying-check"><Check strokeWidth={3} size={52}/></div>
      <div className="flying-line"><CircleCheckBig size={24}/>Milestone complete</div>
    </div>
    <h2>Teamwork in sync.</h2>
    <p>Projects, tasks and progress in one place.</p>
  </section>
}
