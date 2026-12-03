// Header, footer and floating contact buttons: on every page.
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { Link } from "@astryxdesign/core/Link";
import { Icon } from "@astryxdesign/core/Icon";
import { Card } from "@astryxdesign/core/Card";
import { Divider } from "@astryxdesign/core/Divider";
import { TopNav, TopNavItem } from "@astryxdesign/core/TopNav";
import { C, ext } from "./ctx.js";
import { I } from "./icons.jsx";
import { Wrap, CallButton, Address } from "./kit.jsx";

export const NAV = [["/services", "Services"], ["/#how", "How it works"], ["/about", "About"], ["/contact", "Contact"]];

// Lets the Astryx IconButton render as the <summary> of a native <details>, so the phone menu opens without JavaScript.
const Summary = ({ href, to, ...p }) => <summary {...p} />;

export function SkipLink() {
  return <Button variant="primary" label="Skip to content" href="#main" className="tje-skip" />;
}

function Brand() {
  const s = C.site;
  return (
    <Link href="/" color="inherit" aria-label={`${s.name}, home`} className="tje-brand">
      <HStack gap={2.5} align="center">
        <img className="tje-logo" alt="" {...C.logoImg({ w: 86, sizes: "(min-width: 1080px) 86px, (min-width: 720px) 77px, 62px" })} />
        <VStack gap={0} className="tje-brand-txt">
          <Text weight="bold" color="primary" className="tje-brand-name">{s.name}</Text>
          <Text type="supporting" weight="semibold" className="tje-brand-sub">{s.descriptor}</Text>
        </VStack>
      </HStack>
    </Link>
  );
}

function MobileMenu() {
  return (
    <details className="tje-menu">
      <IconButton label="Menu" icon={<Icon icon={I.menu} />} href="#menu" as={Summary} />
      <Card elevation="high" padding={2} className="tje-menu-pop">
        <VStack as="nav" aria-label="Menu" gap={0.5}>
          {NAV.map(([h, t]) => <Button key={h} variant="ghost" label={t} href={h} width="100%" className="tje-menu-item" />)}
          <Divider />
          <CallButton variant="primary" size="md" width="100%" />
        </VStack>
      </Card>
    </details>
  );
}

export function Header({ path }) {
  return (
    <header className="tje-hdr">
      <Wrap gap={0}>
        <TopNav
          label="Main"
          heading={<Brand />}
          endContent={
            <HStack gap={1.5} align="center">
              <HStack as="span" gap={0.5} className="tje-nav">
                {NAV.map(([h, t]) => <TopNavItem key={h} href={h} label={t} isSelected={h === path} />)}
              </HStack>
              <ToggleButton label="Larger text" isPressed={false} data-textsize className="tje-textsize">A+</ToggleButton>
              <CallButton variant="primary" size="md" label={C.site.phoneDisplay} className="tje-hdr-call" />
              <MobileMenu />
            </HStack>
          }
        />
      </Wrap>
    </header>
  );
}

const FooterCol = ({ title, children }) => (
  <VStack gap={3}>
    <Heading level={2} color="inherit" className="tje-ftr-h">{title}</Heading>
    <VStack as="ul" gap={2} className="tje-plain">{children}</VStack>
  </VStack>
);
const FLink = ({ href, children, ...p }) => <li><Link href={href} color="inherit" {...p}>{children}</Link></li>;

export function Footer() {
  const s = C.site, sv = C.services;
  const certs = sv.filter((x) => x.category === "cert").slice(0, 6);
  const biz = sv.filter((x) => ["biz", "legal"].includes(x.category) && x.popular).concat(sv.filter((x) => x.slug === "udyam-registration-msme")).slice(0, 6);
  return (
    <footer className="tje-ftr">
      <Wrap gap={8}>
        <Grid columns={{ minWidth: 200 }} gap={6}>
          <VStack gap={3}>
            <Card padding={2} className="tje-ftr-logo"><img className="tje-logo" {...C.logoImg({ w: 124 })} /></Card>
            <Heading level={2} color="inherit" className="tje-ftr-h">{s.name}</Heading>
            <Address color="inherit" />
            <VStack as="ul" gap={2} className="tje-plain">
              <FLink href={C.tel}>Call {s.phoneDisplay}</FLink>
              <FLink href={C.waGeneral} {...ext}>WhatsApp {s.phoneDisplay}</FLink>
              {s.email && <FLink href={`mailto:${s.email}`}>{s.email}</FLink>}
              <li><Text color="inherit">{C.hoursSummary}</Text></li>
            </VStack>
            {C.branches.map((b) => (
              <Text as="p" key={b.name} color="inherit"><Text weight="semibold" color="inherit">{b.name}</Text><br />{b.line1}, {b.locality}, {b.city} {b.postalCode}</Text>
            ))}
          </VStack>
          <FooterCol title="Certificates">{certs.map((x) => <FLink key={x.slug} href={C.svcUrl(x)}>{x.name}</FLink>)}</FooterCol>
          <FooterCol title="Licences & legal">
            {biz.map((x) => <FLink key={x.slug} href={C.svcUrl(x)}>{x.name}</FLink>)}
            <FLink href="/services">All {sv.length} services</FLink>
          </FooterCol>
          <FooterCol title="About">
            <FLink href="/about">About us</FLink>
            <FLink href="/contact">Contact &amp; directions</FLink>
            <FLink href="/feedback">Feedback &amp; reviews</FLink>
            <FLink href="/privacy-policy">Privacy policy</FLink>
          </FooterCol>
        </Grid>
        <Text as="p" type="supporting" color="inherit" className="tje-ftr-note">
          © {C.YEAR} {s.name}. {s.centreId
            ? `Aaple Sarkar Seva Kendra, Centre ID ${s.centreId}. A privately run centre in Worli, Mumbai, not a government office.`
            : "A private facilitation centre in Worli, Mumbai. Not a government office."} Government fees as per official rates; service charges apply.
        </Text>
      </Wrap>
    </footer>
  );
}

/** Floating Call + WhatsApp, bottom right. `waHref` lets a service page prefill its own message. */
export function Fab({ waHref = C.waGeneral }) {
  return (
    <VStack as="nav" aria-label="Quick contact" gap={2} align="end" className="tje-fab">
      <Button isIconOnly variant="primary" size="md" elevation="high" label={`Call ${C.site.phoneDisplay}`} icon={<Icon icon={I.phone} />} href={C.tel} className="tje-fab-call" />
      <Button isIconOnly variant="whatsapp" size="lg" elevation="high" label="Chat on WhatsApp" icon={<Icon icon={I.whatsapp} size="lg" />} href={waHref} className="tje-fab-wa" {...ext} />
    </VStack>
  );
}
