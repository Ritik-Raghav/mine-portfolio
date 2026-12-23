import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { City } from "@/components/City";
import { Clip } from "@/components/Clip";
import { CopyEmail } from "@/components/CopyEmail";
import { Face, Nav } from "@/components/Nav";
import { OrderLine } from "@/components/OrderLine";
import { PixelIcon } from "@/components/PixelIcon";
import s from "@/components/site.module.css";
import { ABOUT, ANIMATRIX, HELIXA, JOBS, ME, NAV, SCHOOL, SHOPINGER, SMALLER } from "@/content";
import { SkyProvider } from "@/sky/provider";
import animatrix from "@/shots/animatrix.png";
import helixa from "@/shots/helixa.webp";
import shopinger from "@/shots/shopinger.webp";

function Out({ href, children, main = false }: { href: string; children: ReactNode; main?: boolean }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={`${s.btn} ${main ? s.main : ""} notch`}>
      {children}
      <PixelIcon name="out" size={1.5} />
      <span className="sr"> (opens in a new tab)</span>
    </a>
  );
}

/**
 * Asks for well over the pixels the screen needs. A copy made at exactly the shown size
 * would be off by a few pixels, and squeezing it to fit blurs small text. On a phone one side is
 * enlarged, so the text in it can be read.
 */
const SIZES = "(max-width: 620px) 140vw, (max-width: 1280px) and (min-resolution: 1.5dppx) 140vw, (min-resolution: 1.5dppx) 1700px, (max-width: 1280px) 188vw, 2400px";

function Shot({ title, src, alt, right = false }: { title: string; src: StaticImageData; alt: string; right?: boolean }) {
  return (
    <figure className={`${s.window} notch`}>
      <figcaption>{title}</figcaption>
      <div className={`${s.screen} ${right ? s.right : ""}`}><Image src={src} alt={alt} sizes={SIZES} quality={90} /></div>
    </figure>
  );
}

const Facts = ({ items }: { items: { head: string; text: string }[] }) => (
  <dl className={s.facts}>{items.map((d) => <div key={d.head}><dt>{d.head}</dt><dd>{d.text}</dd></div>)}</dl>
);

type Project = {
  name: string; about: string; role: string; when?: string; stack: string;
  numbers?: { value: string; label: string }[];
  did: { head: string; text: string }[];
};

/** Every project is told the same way: what it is, what it looks like, then my part in it. */
function Case({ of, links, children }: { of: Project; links: ReactNode; children: ReactNode }) {
  return (
    <article className={s.case}>
      <header>
        <h3>{of.name}</h3>
        <p className={s.lead}>{of.about}</p>
        <div className={s.row}>{links}</div>
      </header>
      {children}
      <div className={s.cols}>
        <dl className={s.spec}>
          <div><dt>{of.when ? "Role" : "Kind"}</dt><dd>{of.role}</dd></div>
          {of.when && <div><dt>Dates</dt><dd>{of.when}</dd></div>}
          <div><dt>Built with</dt><dd>{of.stack}</dd></div>
        </dl>
        <div>
          {of.numbers && (
            <dl className={s.numbers}>
              {of.numbers.map((n) => <div key={n.label}><dt>{n.label}</dt><dd>{n.value}</dd></div>)}
            </dl>
          )}
          <Facts items={of.did} />
        </div>
      </div>
    </article>
  );
}

const List = ({ items }: { items: string[] }) => <ul className={s.list}>{items.map((t) => <li key={t}>{t}</li>)}</ul>;

export default function Page() {
  return (
    <SkyProvider>
      <a href="#projects" className={s.skip}>Skip to projects</a>
      <Nav />
      <main>
        <section id="top" className={s.hero} aria-label="Intro">
          <City fade roam start={0.64} />
          <div className={s.intro}>
            <h1>hey, i&apos;m ritik.</h1>
            <p>{ME.line}</p>
            <div className={s.row}>
              <a href="#projects" className={`${s.btn} ${s.main} notch`}>see my work</a>
              <a href={ME.resume} download className={`${s.btn} notch`}>get my resume</a>
            </div>
          </div>
        </section>

        <section id="projects" className={s.section}>
          <h2>things i&apos;ve built</h2>
          <Case of={SHOPINGER} links={<Out href={SHOPINGER.link} main>visit shopinger</Out>}>
            <Clip title="shopinger.co.in" name="shopinger" poster={shopinger} sizes={SIZES} alt="Shopinger's home page: festival offers sliding past above two rows of product categories" />
          </Case>
          <Case of={ANIMATRIX} links={<><Out href={ANIMATRIX.demo} main>watch the demo</Out><Out href={ANIMATRIX.link}>code</Out></>}>
            <Shot title="animatrix" src={animatrix} alt="Animatrix's home page, asking what the next video is about, with two videos in production below" />
          </Case>
          <Case of={HELIXA} links={<><Out href={HELIXA.link} main>open the app</Out><Out href={HELIXA.code}>code</Out></>}>
            <Shot right title="app.helixacruises.com" src={helixa} alt="Helixa's sign-in page beside a photo of a cruise ship at dusk" />
          </Case>
          <h3 className={s.minor}>smaller things on github</h3>
          <ul className={s.table}>
            {SMALLER.map((x) => (
              <li key={x.name}>
                <a href={x.href} target="_blank" rel="noreferrer">
                  <b>{x.name}</b><span>{x.text}</span><span>{x.stack}</span><PixelIcon name="out" size={1.5} />
                  <span className="sr"> (opens in a new tab)</span>
                </a>
              </li>
            ))}
          </ul>
        </section>

        <section id="order" className={s.section}>
          <h2>follow an order</h2>
          <p className={`${s.lead} ${s.under}`}>At Shopinger I built the APIs for checkout, stock, payments and shipping. This is that path as a toy. Try to break it: click buy twice, or send the same payment webhook again.</p>
          <OrderLine />
        </section>

        <section id="experience" className={s.section}>
          <h2>where i&apos;ve worked</h2>
          <ol className={s.metro}>
            {JOBS.map((x) => (
              <li key={x.name} className={s.cols}>
                <div>
                  <h3>{x.name}</h3>
                  <p className={s.when}>{x.when}</p>
                </div>
                <div>
                  <p className={s.role}>{x.role}</p>
                  <p>{x.about}</p>
                  {x.did.length > 0 && <List items={x.did} />}
                </div>
              </li>
            ))}
            {SCHOOL.map((x) => (
              <li key={x.name} className={s.cols}>
                <div>
                  <h3>{x.name}</h3>
                  <p className={s.when}>{x.when}</p>
                </div>
                <div>
                  <p className={s.role}>{x.text}</p>
                  <p>{x.at}</p>
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section id="about" className={s.section}>
          <h2>a bit about me</h2>
          <div className={s.half}>
            <div>
              <p className={s.lead}>{ABOUT.lead}</p>
              <p>{ABOUT.more}</p>
              <h3>right now</h3>
              <List items={ABOUT.now} />
            </div>
            <div>
              <h3>what i use</h3>
              <Facts items={ABOUT.tools} />
            </div>
          </div>
        </section>

        <section id="contact" className={s.contact}>
          <div className={s.edge} aria-hidden />
          <div className={s.sayhi}>
            <h2>got a role or a project?</h2>
            <div className={`${s.card} notch`}>
              <p>Email is the quickest way to reach me.</p>
              <div className={s.row}>
                <CopyEmail />
                <a href={ME.resume} download className={`${s.btn} notch`}>get my resume</a>
              </div>
              <a className={s.mail} href={`mailto:${ME.email}`}>{ME.email}</a>
              <div className={s.links}>
                <a href={ME.linkedin} target="_blank" rel="noreferrer">linkedin<PixelIcon name="out" size={1.5} /><span className="sr"> (opens in a new tab)</span></a>
                <a href={ME.github} target="_blank" rel="noreferrer">github<PixelIcon name="out" size={1.5} /><span className="sr"> (opens in a new tab)</span></a>
              </div>
            </div>
          </div>
          <City start={0.76} />
        </section>
      </main>
      <footer className={s.footer}>
        <div className={s.foot}>
          <div className={s.sign}>
            <Face size={4} />
            <div>
              <p className={s.signName}>{ME.full.toLowerCase()}</p>
              <p>{ME.sign}</p>
            </div>
          </div>
          <nav aria-label="Sections">
            <ul>{NAV.map((l) => <li key={l.href}><a href={l.href}>{l.label}</a></li>)}</ul>
          </nav>
          <nav aria-label="Contact links">
            <ul>
              <li><a href={`mailto:${ME.email}`}>email</a></li>
              <li><a href={ME.linkedin} target="_blank" rel="noreferrer">linkedin<span className="sr"> (opens in a new tab)</span></a></li>
              <li><a href={ME.github} target="_blank" rel="noreferrer">github<span className="sr"> (opens in a new tab)</span></a></li>
              <li><a href={ME.resume} download>resume</a></li>
            </ul>
          </nav>
          <a href="#top" className={`${s.btn} ${s.main} ${s.up} notch`}><PixelIcon name="up" />back to top</a>
        </div>
        <div className={s.fine}>
          <p>© 2026 {ME.full}. Made in Gurugram.</p>
          <p>The city, the cars and the little me are all drawn in code.</p>
        </div>
      </footer>
    </SkyProvider>
  );
}
