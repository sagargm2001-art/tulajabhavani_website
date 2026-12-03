// Page bodies. The <main> wrapper, header and footer come from render.jsx.
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { Icon } from "@astryxdesign/core/Icon";
import { Card } from "@astryxdesign/core/Card";
import { Token } from "@astryxdesign/core/Token";
import { C, ext } from "./ctx.js";
import { I } from "./icons.jsx";
import { Wrap, Band, SectionHead, PageHead, WaButton, CallButton, StatusLine, Notice, Address, Branches, HoursTable, MapFacade, IconTile } from "./kit.jsx";
import { Finder, Desk, Steps, Feats, Stats, Visit, Faq, Carousel, EnquiryForm, Checklist, Facts, CtaCard, SmallVisit, Related } from "./blocks.jsx";

/* prose helpers for long text */
const P = ({ children }) => <Text as="p" className="tje-p">{children}</Text>;
const H2 = ({ children, id }) => <Heading level={2} id={id} className="tje-prose-h">{children}</Heading>;
const UL = ({ items }) => <VStack as="ul" gap={1.5} className="tje-ul">{items.map((x, i) => <li key={i}><Text>{x}</Text></li>)}</VStack>;
const Prose = ({ children }) => <VStack as="article" gap={3} className="tje-prose">{children}</VStack>;
const Detail = ({ main, aside, label }) => (
  <Wrap gap={0} className="tje-detail-wrap">
    <Grid className="tje-detail" gap={8}>
      {main}
      <VStack as="aside" gap={3} aria-label={label} className="tje-aside">{aside}</VStack>
    </Grid>
  </Wrap>
);

/* ---------------- home ---------------- */
export function Home() {
  const s = C.site, sv = C.services;
  return (
    <>
      <VStack as="section" className="tje-hero" aria-labelledby="hero-h">
        <Wrap>
          <Grid columns={{ minWidth: 400, max: 2 }} gap={8} align="center">
            <VStack gap={5}>
              <Token icon={<Icon icon={I.pin} />} label={`${s.descriptor}, Mumbai`} color="orange" size="lg" className="tje-eyebrow" />
              <Heading level={1} id="hero-h" type="display-1" textWrap="balance" className="tje-hero-h">
                Government certificates and documents, <Text type="inherit" color="accent">handled properly.</Text>
              </Heading>
              <Text as="p" size="lg" color="secondary" className="tje-measure">
                Caste, income, domicile, PAN, passport, Gumasta, rent agreements and {sv.length - 7} more services. We check your documents before filing, submit the application, and follow it up until it is issued.
              </Text>
              <HStack gap={2} wrap="wrap"><WaButton /><CallButton /></HStack>
              <VStack as="ul" gap={1.5} className="tje-plain">
                {[`Serving Worli since ${s.since}`, "Documents checked before filing", "Help in Marathi, Hindi and English"].map((t) => (
                  <HStack as="li" key={t} gap={1.5} align="center"><Icon icon={I.check} color="success" size="sm" /><Text color="secondary" weight="medium">{t}</Text></HStack>
                ))}
              </VStack>
              <StatusLine />
            </VStack>
            <Finder />
          </Grid>
        </Wrap>
      </VStack>

      <Carousel list={s.banners?.home || []} />
      <Stats />

      <Band id="services" label="services-h" alt>
        <SectionHead kicker="Services" title="Everything we help with" id="services-h" intro="Pick a category, then open a service to see its document checklist." />
        <Desk level={3} />
      </Band>

      <Band id="how" label="how-h">
        <SectionHead kicker="How it works" title="Four steps, one visit for most services" id="how-h" />
        <Steps />
      </Band>

      <Band label="why-h" alt>
        <SectionHead kicker="Why people come to us" title="Less running around, fewer rejections" id="why-h" />
        <Feats />
      </Band>

      <Band id="visit" label="visit-h">
        <SectionHead kicker="Visit us" title="Walk in at Worli" id="visit-h" end={<StatusLine />} />
        <Grid columns={{ minWidth: 340, max: 2 }} gap={5}>
          <Visit />
          <MapFacade />
        </Grid>
      </Band>

      <Band id="faq" label="faq-h" alt>
        <SectionHead kicker="Questions" title="Before you visit" id="faq-h" />
        <Grid className="tje-detail" gap={6}>
          <VStack gap={4}><Faq /><Notice /></VStack>
          <Card padding={5} className="tje-cta">
            <VStack gap={3}>
              <Heading level={3} color="inherit">Still not sure what you need?</Heading>
              <Text as="p" color="inherit" className="tje-cta-p">Send us a message with what the certificate is for. We reply with the exact documents and fee.</Text>
              <VStack gap={2}>
                <WaButton size="lg" width="100%" label="Ask on WhatsApp" />
                <CallButton size="lg" width="100%" className="tje-cta-call" />
              </VStack>
            </VStack>
          </Card>
        </Grid>
      </Band>
    </>
  );
}

/* ---------------- services directory ---------------- */
export function Services() {
  return (
    <>
      <PageHead crumbs={[["Home", "/"], ["Services", "/services"]]} title="All services" lede="Search, or pick a category, then open a service to see its document checklist." />
      <Band className="tje-band-top"><Desk search level={2} /></Band>
    </>
  );
}

/* ---------------- one service ---------------- */
const STEPS_TITLE = "How it works";
export function Service({ s, related, waHref }) {
  const short = s.name.replace(/\s*\(.*\)/, "");
  const sections = s.sections.map((sec, i) => (
    <VStack key={i} gap={2}>
      <H2>{sec.heading.replace(/^Eligibility Criteria$/, "Who can apply")}</H2>
      {sec.items.length > 0 && <UL items={sec.items} />}
      {sec.paragraphs.filter((p) => !/^(visit us today|start your)/i.test(p)).map((p, j) => <P key={j}>{p}</P>)}
    </VStack>
  ));
  return (
    <>
      <PageHead crumbs={[["Home", "/"], ["Services", "/services"], [s.name, C.svcUrl(s)]]} title={s.name} mr={s.nameMr} lede={s.summary}>
        <HStack gap={2} wrap="wrap"><WaButton href={waHref} label="Ask about this on WhatsApp" /><CallButton /></HStack>
      </PageHead>
      <Detail
        label="Contact and related services"
        main={
          <Prose>
            <Checklist s={s} />
            <H2>About this service</H2>
            {s.intro.map((p, i) => <P key={i}>{p}</P>)}
            {sections}
            <H2>{STEPS_TITLE}</H2>
            <VStack as="ol" gap={1.5} className="tje-ol">
              {C.steps.map(([h, p]) => <li key={h}><Text><Text weight="semibold">{h}.</Text> {p}</Text></li>)}
            </VStack>
            <Notice />
          </Prose>
        }
        aside={<>
          <CtaCard title={`Need help with ${short}?`} text="Send us a message with what you have. We will tell you what is missing and what it costs." waHref={waHref} />
          <Facts s={s} />
          <SmallVisit />
          <Related items={related} />
        </>}
      />
    </>
  );
}

/* ---------------- about ---------------- */
export function About() {
  const s = C.site, sv = C.services, about = s.banners?.about;
  return (
    <>
      <PageHead crumbs={[["Home", "/"], ["About", "/about"]]} title={`About ${s.name}`}
        lede={`A neighbourhood document and government-services centre in Worli, helping families, students, pensioners and small businesses since ${s.since}.`} />
      <Stats />
      <Detail
        label="Contact and opening hours"
        main={
          <Prose>
            {about && C.hasBanner(about) && (
              <figure className="tje-figure">
                <img {...C.bannerImg(about, { sizes: "(min-width: 960px) 700px, calc(100vw - 32px)" })} />
                {about.caption && <figcaption><Text type="supporting" color="secondary">{about.caption}</Text></figcaption>}
              </figure>
            )}
            <H2>What we do</H2>
            <P>Government paperwork takes time, and small mistakes send applications back. We help you get it right the first time: we tell you exactly which documents you need, check them before filing, submit the application on the official portal, and follow it up until your certificate or licence is issued.</P>
            <P>For {C.years} years we have helped people from Worli, Lower Parel, Prabhadevi, Parel and Dadar with:</P>
            <VStack as="ul" gap={1.5} className="tje-ul">
              {Object.entries(s.categories).map(([k, c]) => {
                const list = sv.filter((x) => x.category === k);
                return (
                  <li key={k}><Text><Text weight="semibold">{c.name}</Text>: {list.slice(0, 4).map((x, i) => <span key={x.slug}>{i > 0 && ", "}<Link href={C.svcUrl(x)}>{x.name}</Link></span>)}{list.length > 4 ? " and more" : ""}</Text></li>
                );
              })}
            </VStack>
            <H2>How we work</H2>
            <VStack as="ul" gap={1.5} className="tje-ul">
              {[["Clear cost.", "You know the government fee and our service charge before we begin."], ["Checked documents.", "Every paper is checked before filing."], ["Your language.", "Marathi, Hindi or English."], ["Your data stays private.", "Documents are used only for your application."]].map(([b, t]) => (
                <li key={b}><Text><Text weight="semibold">{b}</Text> {t}</Text></li>
              ))}
            </VStack>
            <H2>Who we are not</H2>
            <Notice />
            <H2>How it works</H2>
            <Steps />
          </Prose>
        }
        aside={<>
          <CtaCard title="Talk to us" text="Not sure what you need? Tell us your situation and we will guide you." />
          <Card padding={4}>
            <VStack gap={2}>
              <HStack gap={2} align="center"><Icon icon={I.clock} color="warning" /><Heading level={3}>Opening hours</Heading></HStack>
              <HoursTable />
            </VStack>
          </Card>
        </>}
      />
    </>
  );
}

/* ---------------- contact ---------------- */
export function Contact() {
  const s = C.site;
  return (
    <>
      <PageHead crumbs={[["Home", "/"], ["Contact", "/contact"]]} title="Contact us" lede="The quickest way to reach us is WhatsApp or a phone call. You can also walk in during opening hours.">
        <StatusLine />
      </PageHead>
      <Band className="tje-band-top">
        <Grid columns={{ minWidth: 340, max: 2 }} gap={5} align="start">
          <Card padding={5}>
            <VStack gap={4}>
              <VStack gap={1}><Heading level={2} className="tje-h-sm">Send an enquiry</Heading><Text color="secondary">Fill this in and it opens WhatsApp with your message ready to send.</Text></VStack>
              <EnquiryForm />
            </VStack>
          </Card>
          <VStack gap={5}>
            <Card padding={5}>
              <VStack gap={4}>
                <Heading level={2} className="tje-h-sm">Reach us directly</Heading>
                <HStack gap={2} wrap="wrap"><CallButton variant="primary" /><WaButton label="WhatsApp" /></HStack>
                {s.email && <Text as="p">Email: <Link href={`mailto:${s.email}`}>{s.email}</Link></Text>}
                <VStack gap={2}>
                  <HStack gap={2} align="center"><Icon icon={I.pin} color="warning" /><Heading level={3}>Address</Heading></HStack>
                  <Address withName />
                  <Branches />
                </VStack>
                <VStack gap={2}>
                  <HStack gap={2} align="center"><Icon icon={I.clock} color="warning" /><Heading level={3}>Opening hours</Heading></HStack>
                  <HoursTable />
                </VStack>
              </VStack>
            </Card>
            <MapFacade />
          </VStack>
        </Grid>
      </Band>
    </>
  );
}

/* ---------------- feedback ---------------- */
export function Feedback() {
  const s = C.site;
  return (
    <>
      <PageHead crumbs={[["Home", "/"], ["Feedback", "/feedback"]]} title="Share your feedback" lede="Your review helps neighbours find a centre they can trust, and your suggestions help us improve." />
      <Band className="tje-band-top">
        <Grid columns={{ minWidth: 300, max: 2 }} gap={5}>
          <Card padding={5}>
            <VStack gap={3} align="start">
              <IconTile icon={I.star} color="yellow" size="lg" />
              <Heading level={2} className="tje-h-sm">Review us on Google</Heading>
              <Text as="p" color="secondary">Had a good experience? A short Google review takes a minute and means a lot to a small business.</Text>
              <Button variant="primary" size="lg" label="Write a Google review" href={C.reviewUrl} {...ext} />
            </VStack>
          </Card>
          <Card padding={5}>
            <VStack gap={3} align="start">
              <IconTile icon={I.chat} color="green" size="lg" />
              <Heading level={2} className="tje-h-sm">Tell us privately</Heading>
              <Text as="p" color="secondary">Something we could do better? Message the owner directly.</Text>
              <WaButton href={C.wa(`Feedback for ${s.name}: `)} label="Send feedback on WhatsApp" />
            </VStack>
          </Card>
        </Grid>
      </Band>
    </>
  );
}

/* ---------------- privacy ---------------- */
export function Privacy() {
  const s = C.site;
  return (
    <>
      <PageHead crumbs={[["Home", "/"], ["Privacy policy", "/privacy-policy"]]} title="Privacy policy">
        <Text type="supporting" color="secondary">Last updated {C.BUILD_DATE}</Text>
      </PageHead>
      <Band className="tje-band-top">
        <Prose>
          <H2>This website</H2>
          <P>This website does not use cookies, advertising trackers or analytics that identify you. The enquiry form does not send anything to our server: it opens WhatsApp on your phone with your message filled in, and you choose whether to send it. Document checklist ticks are saved only in your own browser.</P>
          <H2>Information you give us</H2>
          <P>When you contact us or apply for a service, we collect only what the application needs, such as your name, mobile number, address and the documents the government department requires. We use this information only to prepare, file and follow up your application, and to contact you about it.</P>
          <H2>Sharing</H2>
          <P>We share your information only with the government department or official portal that handles your application, or where the law requires it. We do not sell or rent your data.</P>
          <H2>Storage and retention</H2>
          <P>We keep copies of your documents only for as long as your application needs them, and delete them afterwards unless the law requires us to keep them.</P>
          <H2>Your rights</H2>
          <P>Under the Digital Personal Data Protection Act, 2023, you can ask us what personal data we hold about you, ask us to correct it, or ask us to delete it once your application is complete. Contact us on {s.phoneDisplay} or visit the centre.</P>
          <H2>Contact</H2>
          <P>{s.name}, {C.addrLine}. Phone and WhatsApp: <Link href={C.tel}>{s.phoneDisplay}</Link>{s.email && <>, email: <Link href={`mailto:${s.email}`}>{s.email}</Link></>}.</P>
        </Prose>
      </Band>
    </>
  );
}

/* ---------------- 404 ---------------- */
export function NotFound() {
  return (
    <PageHead title="We couldn't find that page" lede="It may have moved. Try the service list, or ask us directly.">
      <HStack gap={2} wrap="wrap"><Button variant="primary" size="lg" label="See all services" href="/services" /><WaButton /></HStack>
    </PageHead>
  );
}
