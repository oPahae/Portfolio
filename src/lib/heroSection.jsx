import { ArrowDownRight, Download, MapPin } from "lucide-react";
import { siteConfig, socialLinks } from "./portfolio";
import { container, buttonPrimary, buttonSecondary } from "./classes";
export default function HeroSection({ cvFile }) {
  return (
    <section id="accueil" className="scroll-mt-16">
      <div className={container + " heroPage"}>
        <div>
          <div className="mb-5 flex items-center gap-3 font-semibold text-violet-400 dark:text-violet-500">
            <span className="w-7 h-0.5 bg-current" />
            {siteConfig.role}
          </div>
          <h1>
            Bahaa-eddine
            <br />
            <span>Lamrissi</span>
          </h1>
          <p className="mt-6 max-w-lg text-lg text-muted dark:text-muted-dark">
            I build web and mobile applications with React, Spring Boot and
            Flutter. I’m currently studying Computer Systems and Networks at FST
            Settat in Morocco.
          </p>
          <div className="flex flex-wrap gap-3 mt-7">
            <a href="#projets" className={buttonPrimary}>
              Explore projects <ArrowDownRight size={17} />
            </a>
            {cvFile && (
              <a href={cvFile} download className={buttonSecondary}>
                <Download size={16} />
                Download CV
              </a>
            )}
          </div>
          <div className="mt-7 flex flex-wrap gap-6 text-sm">
            {socialLinks.map(({ icon: Icon, name, url }) => (
              <a
                key={name}
                href={url}
                target="_blank"
                rel="noreferrer"
                className="flex gap-2 items-center hover:text-violet-400"
              >
                <Icon size={17} />
                {name}
              </a>
            ))}
          </div>
        </div>
        <div className="portrait">
          <img src="/portrait.webp" alt={siteConfig.name} />
          <span>
            <MapPin size={16} />
            Settat, Morocco
          </span>
        </div>
      </div>
    </section>
  );
}
