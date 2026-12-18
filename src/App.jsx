import React, { useEffect, useRef, useState } from 'react';
import { Sketch, Frame } from './Sketch.jsx';
import { desk, scribble, archive, barGame, homeLab, gameSoon, arrow } from './drawings.js';
import { GAME_URL } from './config.js';

const EMAIL = 'iraunaqca@gmail.com';
const GITHUB = 'https://github.com/Uch1hx';
const LINKEDIN = 'https://www.linkedin.com/in/balraj-singh-464ab1262/';

// Fades sections up as they scroll into view.
function useReveal() {
  useEffect(() => {
    const els = document.querySelectorAll('.reveal');
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12 }
    );
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
}

function Nav() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  return (
    <nav className={`nav ${scrolled ? 'nav-scrolled' : ''}`}>
      <div className="nav-inner">
        <a href="#top" className="nav-name">Balraj Singh</a>
        <div className="nav-links">
          <a href="#about">About</a>
          <a href="#work">Work</a>
          <a href="#play">Play</a>
          <a href="#skills">Skills</a>
          <a href={`mailto:${EMAIL}`} className="nav-cta">Contact</a>
        </div>
      </div>
    </nav>
  );
}

function Hero() {
  return (
    <header className="hero" id="top">
      <p className="eyebrow hand reveal">Open to IT support roles · Fraser Valley</p>
      <h1 className="hero-title reveal">
        Balraj{' '}
        <span className="name-wrap">
          Singh.
          <Sketch viewBox="0 0 400 40" draw={scribble} className="name-scribble" delay={0.5} />
        </span>
      </h1>
      <p className="hero-sub reveal">
        BCIS student at the University of the Fraser Valley, graduating April 2027. I fix problems, automate the
        boring parts, and stay calm while doing it.
      </p>
      <div className="hero-actions reveal">
        <a className="btn" href={`mailto:${EMAIL}`}>Email me</a>
        <a className="link-more" href="#work">See my work <span aria-hidden>›</span></a>
      </div>
      <div className="hero-art reveal">
        <Sketch viewBox="0 0 660 390" draw={desk} delay={0.2} label="Pencil sketch of a computer desk with a tower PC, monitor and a cocktail glass" />
      </div>
    </header>
  );
}

function Stats() {
  const stats = [
    ['Apr 2027', 'BCIS graduation'],
    ['~20', 'Python scripts shipped'],
    ['A / A-', 'Networking grades'],
    ['A+', 'CompTIA in progress'],
  ];
  return (
    <section className="stats reveal" aria-label="Quick facts">
      {stats.map(([n, l]) => (
        <div className="stat" key={l}>
          <b>{n}</b>
          <span>{l}</span>
        </div>
      ))}
    </section>
  );
}

function SectionHead({ num, kicker, title, children }) {
  return (
    <div className="section-head reveal">
      <p className="kicker hand">
        {num} — {kicker}
      </p>
      <h2>{title}</h2>
      {children && <p className="lede">{children}</p>}
    </div>
  );
}

function About() {
  return (
    <section id="about" className="section">
      <SectionHead num="01" kicker="about" title="Calm under pressure. Curious under the hood." />
      <div className="about-grid reveal">
        <p className="big-quote">
          I build and fix my own PCs, <mark>networking is my strongest coursework</mark>, and I'm practicing Active
          Directory and Microsoft 365 in a home lab while working toward CompTIA A+.
        </p>
        <div className="about-body">
          <p>
            The rest of my work history is bartending — most recently senior bartender in Abbotsford. It taught me
            the support skill that matters most: someone is frustrated, they can't explain what's wrong, and you stay
            calm, find the actual problem, and fix it without making them feel dumb.
          </p>
          <p>My coworkers came to me first when something went wrong on shift.</p>
        </div>
      </div>
    </section>
  );
}

function Project({ title, meta, art, artBox, children, link, wide }) {
  return (
    <Frame className={`card reveal ${wide ? 'card-wide' : ''}`}>
      <div className="card-art">
        <Sketch viewBox={artBox} draw={art} />
      </div>
      <div className="card-text">
        <p className="meta">{meta}</p>
        <h3>{title}</h3>
        <p>{children}</p>
        {link}
      </div>
    </Frame>
  );
}

function Work() {
  return (
    <section id="work" className="section">
      <SectionHead num="02" kicker="work" title="Things I've built." />
      <div className="cards">
        <Project
          wide
          title="SACDA Archive Automation"
          meta="Python · PyQt5 · 2022–2023"
          art={archive}
          artBox="0 0 300 110"
          link={
            <>
              <a className="link-more" href="https://github.com/Uch1hx/sacda-archive-automation" target="_blank" rel="noreferrer">
                View on GitHub <span aria-hidden>›</span>
              </a>{' '}
              <a className="link-more" href="https://www.ufv.ca/sasi/research/research-students/#:~:text=Balraj%20Singh" target="_blank" rel="noreferrer">
                Listed on UFV's SASI page <span aria-hidden>›</span>
              </a>
            </>
          }
        >
          Digitizing for the South Asian Canadian Digital Archive at UFV, every item needed the same steps done by
          hand. Nobody asked me to automate it — I taught myself Python and wrote around 20 scripts for batch
          conversion, compression, and renaming, plus a desktop app so the team could run them with buttons.
        </Project>
        <Project
          title="Last Call — Bar-Management Game"
          meta="Processing 3D · COMP-360"
          art={barGame}
          artBox="0 0 300 110"
          link={
            <a className="link-more" href="#play">
              Play it here <span aria-hidden>›</span>
            </a>
          }
        >
          A top-down bar-management game built solo for Computer Graphics, from the world I knew best. Scored
          100/100.
        </Project>
        <Project title="AD / Microsoft 365 Home Lab" meta="Windows Server · Entra ID · In progress" art={homeLab} artBox="0 0 300 110">
          A two-VM lab: domain controller with AD DS, DNS, DHCP, and Group Policy, plus a domain-joined Windows 11
          client. Built to practice the account and policy work help desks do every day.
        </Project>
      </div>
    </section>
  );
}

function Play() {
  const [started, setStarted] = useState(false);
  const frameRef = useRef(null);
  return (
    <section id="play" className="section">
      <SectionHead num="03" kicker="play" title="Pull up a stool.">
        Last Call, my COMP-360 bartending game — built in Processing, ported to run right here in your browser.
      </SectionHead>
      <Frame className="game reveal" opts={{ strokeWidth: 2 }}>
        {GAME_URL ? (
          started ? (
            <iframe ref={frameRef} src={GAME_URL} title="Last Call bar-management game" allow="fullscreen" allowFullScreen />
          ) : (
            <button className="game-start" onClick={() => setStarted(true)}>
              <Sketch viewBox="0 0 300 110" draw={barGame} className="game-start-art" />
              <span className="btn">Click to play</span>
              <span className="game-hint">Best on a computer · WASD to move · click guests and stations</span>
            </button>
          )
        ) : (
          <div className="game-soon">
            <Sketch viewBox="0 0 600 340" draw={gameSoon} label="Sketch of an empty bar with three stools — the game is coming soon" />
          </div>
        )}
      </Frame>
      {GAME_URL && started && (
        <p className="game-note hand">
          <Sketch viewBox="0 0 100 44" draw={arrow} className="note-arrow" />
          click inside the game so it gets your keyboard — or hit Full screen on the title
        </p>
      )}
    </section>
  );
}

function Skills() {
  const skills = [
    'Windows 11 support',
    'Microsoft 365',
    'Active Directory',
    'Networking',
    'Hardware troubleshooting',
    'Python automation',
    'Customer service',
    'Working toward CompTIA A+',
  ];
  return (
    <section id="skills" className="section">
      <SectionHead num="04" kicker="skills" title="What I bring to the desk." />
      <ul className="skills reveal">
        {skills.map((s) => (
          <Frame as="li" shape="ellipse" key={s} pad={3} opts={{ strokeWidth: 1.1 }}>
            {s}
          </Frame>
        ))}
      </ul>
    </section>
  );
}

function Education() {
  const grades = [
    ['CIS 192', 'Networking', 'A-'],
    ['CIS 291', 'Networking', 'A'],
    ['CIS 341', 'System administration', 'A-'],
    ['COMP 155', 'Object-oriented programming', 'A-'],
  ];
  return (
    <section id="education" className="section">
      <SectionHead num="05" kicker="education" title="Bachelor of Computer Information Systems.">
        University of the Fraser Valley · 2024–2027
      </SectionHead>
      <div className="grades reveal">
        {grades.map(([code, name, g]) => (
          <Frame shape="underline" className="grade-row" key={code} pad={0} opts={{ stroke: '#8b877e', strokeWidth: 1 }}>
            <span className="g-code">{code}</span>
            <span className="g-name">{name}</span>
            <span className="g-grade hand">{g}</span>
          </Frame>
        ))}
      </div>
    </section>
  );
}

function Contact() {
  return (
    <section id="contact" className="section contact reveal">
      <p className="kicker hand">06 — say hi</p>
      <h2 className="contact-title">Let's fix something together.</h2>
      <div className="hero-actions center">
        <a className="btn" href={`mailto:${EMAIL}`}>{EMAIL}</a>
      </div>
      <div className="contact-links">
        <a className="link-more" href={GITHUB} target="_blank" rel="noreferrer">GitHub <span aria-hidden>›</span></a>
        <a className="link-more" href={LINKEDIN} target="_blank" rel="noreferrer">LinkedIn <span aria-hidden>›</span></a>
      </div>
    </section>
  );
}

export default function App() {
  useReveal();
  return (
    <>
      <div className="paper" aria-hidden="true" />
      <Nav />
      <main className="wrap">
        <Hero />
        <Stats />
        <About />
        <Work />
        <Play />
        <Skills />
        <Education />
        <Contact />
      </main>
      <footer className="footer">
        <span>Balraj Singh · Abbotsford, BC</span>
        <span className="hand">drawn in pencil, built in React</span>
      </footer>
    </>
  );
}
