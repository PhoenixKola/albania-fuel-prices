import type { ExplainerSection } from "../../config/explainers";

export default function ExplainerSections({ sections }: { sections: ExplainerSection[] }) {
  return <>{sections.map((section) => (
    <section className="contentSection" key={section.title}>
      <h2 className="contentHeading">{section.title}</h2>
      {section.paragraphs.map((text) => <p className="contentBody" key={text}>{text}</p>)}
      {section.bullets ? <ul className="contentList">{section.bullets.map(([term, text]) => <li key={term}><strong>{term}:</strong> {text}</li>)}</ul> : null}
      {section.closing ? <p className="contentBody">{section.closing}</p> : null}
    </section>
  ))}</>;
}
