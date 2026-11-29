'use client';

import {
  CONTACT_GROUP_SECTIONS,
  CONTACT_JOIN_INSTRUCTION,
  CONTACT_WECHAT_ID,
  type ContactText,
} from '@cuberoot/shared/contact';
import BackHome from '@/components/BackHome';
import AppLink from '@/components/AppLink';
import { T, tr } from '@/i18n/tr';
import ContactDetails from '@/components/ContactDetails';
import './contact.css';

function GroupName({ name }: { name: ContactText }) {
  return (
    <li>
      <T
        zh={name.zh}
        en={<><span>{name.en}</span><small>{name.zh}</small></>}
      />
    </li>
  );
}

function JoinInstruction() {
  const instruction = tr(CONTACT_JOIN_INSTRUCTION);
  const [before, after] = instruction.split(CONTACT_WECHAT_ID);
  return <>{before}<strong>{CONTACT_WECHAT_ID}</strong>{after}</>;
}

export default function ContactPage() {
  const sections = [
    { id: 'contact-details', label: tr({ zh: '联系方式', en: 'Contact details' }) },
    { id: 'contact-join-title', label: tr({ zh: '进群方法', en: 'How to join' }) },
    ...CONTACT_GROUP_SECTIONS.map(section => ({ id: section.id, label: tr(section.title) })),
  ];

  return (
    <main className="contact-page">
      <header className="contact-header">
        <BackHome />
        <h1>{tr({ zh: '联系方式', en: 'Contact' })}</h1>
      </header>
      <div className="contact-layout">
        <nav className="contact-index" aria-label={tr({ zh: '联系目录', en: 'Contact navigation' })}>
          {sections.map(({ id, label }) => <a key={id} href={`#${id}`}>{label}</a>)}
        </nav>
        <div className="contact-body">
          <section id="contact-details" className="contact-profile">
            <div className="contact-profile-copy">
              <ContactDetails />
              <p><AppLink href="/?guide=true" prefetch={false}>{tr({ zh: '新手指南', en: 'Beginner guide' })}</AppLink></p>
            </div>
          </section>

          <section className="contact-join" aria-labelledby="contact-join-title">
            <h2 id="contact-join-title">{tr({ zh: '进群方法', en: 'How to join' })}</h2>
            <p><JoinInstruction /></p>
          </section>

          <div className="contact-directory">
            {CONTACT_GROUP_SECTIONS.map((section) => (
              <section className="contact-section" aria-labelledby={section.id} key={section.id}>
                <div className="contact-section-heading">
                  <div>
                    <h2 id={section.id}>{tr(section.title)}</h2>
                    <p>{tr(section.description)}</p>
                  </div>
                </div>

                <div className="contact-blocks">
                  {section.blocks.map((block) => (
                    <div className="contact-block" key={block.title.zh}>
                      <h3>{tr(block.title)}</h3>
                      <ul className="contact-list">
                        {block.groups.map((name) => <GroupName name={name} key={name.zh} />)}
                      </ul>
                    </div>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
