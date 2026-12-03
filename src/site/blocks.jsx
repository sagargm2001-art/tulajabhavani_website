// Page sections, all built from Astryx components. Interactive parts render in their "JavaScript on" state;
// app.js adds behaviour, and nojs.css (loaded in <noscript>) unfolds everything for visitors without JavaScript.
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Link } from "@astryxdesign/core/Link";
import { Icon } from "@astryxdesign/core/Icon";
import { Card } from "@astryxdesign/core/Card";
import { Token } from "@astryxdesign/core/Token";
import { Badge } from "@astryxdesign/core/Badge";
import { List, ListItem } from "@astryxdesign/core/List";
import { TabList, Tab } from "@astryxdesign/core/TabList";
import { TextInput } from "@astryxdesign/core/TextInput";
import { TextArea } from "@astryxdesign/core/TextArea";
import { Field } from "@astryxdesign/core/Field";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { C, cx, ext } from "./ctx.js";
import { I, CAT } from "./icons.jsx";
import { Wrap, Band, SectionHead, IconTile, WaButton, CallButton, StatusLine, Address, Branches, HoursTable, MapFacade, WaLink } from "./kit.jsx";

const noop = () => {};

/* ---------------- hero finder ---------------- */
export function Finder() {
  const sv = C.services;
  return (
    <Card elevation="med" padding={5} className="tje-finder" data-finder>
      <VStack gap={3}>
        <Heading level={2} className="tje-finder-h">What do you need?</Heading>
        <TextInput type="search" id="finder-q" label="Search all services" isLabelHidden value="" size="lg" startIcon="search"
          placeholder="Type a service, e.g. caste" autoComplete="off" enterKeyHint="go" />
        <HStack gap={1.5} wrap="wrap" aria-label="Popular searches">
          {C.QUICK.map(([t, q]) => <Token key={q} label={t} href={`/services?q=${encodeURIComponent(q)}`} data-fill={q} />)}
        </HStack>
        <List density="compact" edge="flush" aria-label="Matching services" className="tje-results" id="finder-results">
          {sv.map((s) => (
            <ListItem key={s.slug} href={C.svcUrl(s)} label={s.name} data-k={C.kw(s)} data-pop={s.popular ? 1 : 0} hidden={!s.popular || undefined}
              endContent={<Text type="supporting" color="secondary">{s.documents.length} documents</Text>} />
          ))}
        </List>
        <Text as="p" type="supporting" color="secondary" id="finder-none" hidden>No match. <WaLink />, we handle many more services.</Text>
        <Link href="/services" isStandalone>See all {sv.length} services</Link>
      </VStack>
    </Card>
  );
}

/* ---------------- service desk: category tabs + rows ---------------- */
export const deskGroups = () => [
  { key: "popular", name: "Popular", nameMr: "लोकप्रिय", items: C.services.filter((s) => s.popular) },
  ...Object.entries(C.site.categories).map(([k, c]) => ({ key: k, name: c.name, nameMr: c.nameMr, items: C.services.filter((s) => s.category === k) })),
];

/** The category strip. Rendered once per state for the class-swap table (see twins in render.jsx). */
export function DeskTabs({ groups, value }) {
  return (
    <TabList value={value} onChange={noop} hasDivider className="tje-desk-tabs" aria-label="Service categories" data-desk-tabs>
      {groups.map((g) => (
        <Tab key={g.key} value={g.key} label={g.name} data-c={g.key} panelId={`panel-${g.key}`}
          endContent={<Badge label={String(g.items.length)} />} />
      ))}
    </TabList>
  );
}

function ServiceRow({ s }) {
  const cat = CAT[s.category];
  return (
    <ListItem as="li" href={C.svcUrl(s)} data-svc data-k={C.kw(s)}
      startContent={<IconTile icon={cat.icon} color={cat.color} />}
      label={<Text weight="semibold">{s.name}</Text>}
      description={<Text type="supporting" color="secondary" lang="mr">{s.nameMr}</Text>}
      endContent={<HStack gap={2} align="center"><Text type="supporting" color="secondary" className="tje-docs-n">{s.documents.length} docs</Text><Icon icon={I.arrow} size="sm" color="secondary" /></HStack>} />
  );
}

export function Desk({ search = false, level = 3 }) {
  const groups = deskGroups();
  const H = level;
  return (
    <VStack gap={4} className={cx("tje-desk", search && "tje-desk-search")} data-desk>
      {search && (
        <VStack gap={1.5} className="tje-desk-q">
          <TextInput type="search" id="desk-q" label="Search all services" isLabelHidden value="" size="lg" startIcon="search"
            placeholder="Search, e.g. caste, income, rent…" autoComplete="off" enterKeyHint="search" data-q />
          <Text type="supporting" color="secondary" data-count aria-live="polite">All {C.services.length} services</Text>
        </VStack>
      )}
      <DeskTabs groups={groups} value={groups[0].key} />
      <VStack gap={4} className="tje-panels">
        {groups.map((g, i) => (
          <Card key={g.key} role="region" aria-labelledby={`panel-h-${g.key}`} padding={4} id={`panel-${g.key}`} data-panel={g.key} className="tje-panel" hidden={i > 0 || undefined}>
            <VStack gap={3}>
              <HStack gap={2} align="center" wrap="wrap">
                <Heading level={H} id={`panel-h-${g.key}`} className="tje-panel-h">{g.name}</Heading>
                <Text lang="mr" weight="semibold" className="tje-mr">{g.nameMr}</Text>
                <Text type="supporting" color="secondary" className="tje-push tje-panel-n">{g.items.length} services</Text>
              </HStack>
              <List hasDividers edge="flush" className="tje-svc-list">
                {g.items.map((s) => <ServiceRow key={s.slug} s={s} />)}
              </List>
            </VStack>
          </Card>
        ))}
        <EmptyState data-empty hidden title="No service matched your search." description="We handle many more government services. Tell us what you need."
          actions={<WaButton size="md" label="Ask on WhatsApp" />} />
      </VStack>
      <Text as="p" color="secondary">
        Can't find your service? <WaLink />{!search && <> · <Link href="/services">Browse all {C.services.length} services</Link></>}
      </Text>
    </VStack>
  );
}

/* ---------------- how it works ---------------- */
export function Steps() {
  return (
    <Grid role="list" columns={{ minWidth: 220, max: 4 }} gap={3} className="tje-steps">
      {C.steps.map(([h, p], i) => (
        <Card role="listitem" key={h} padding={5} className="tje-reveal">
          <VStack gap={2}>
            <Text type="display-3" weight="bold" color="accent" className="tje-step-n" aria-hidden="true">{String(i + 1).padStart(2, "0")}</Text>
            <Heading level={3}>{h}</Heading>
            <Text as="p" color="secondary">{p}</Text>
          </VStack>
        </Card>
      ))}
    </Grid>
  );
}

const FEATS = [
  ["list", "blue", "Documents checked first", "We go through every paper before filing, so your application is not sent back for a missing document."],
  ["bell", "orange", "Updates on WhatsApp", "No need to keep calling or visiting. We message you when there is progress or when we need something."],
  ["lang", "green", "Help in your language", "We explain forms and requirements in Marathi, Hindi or English, whichever you prefer."],
  ["shield", "purple", "Clear about cost", "You know the government fee and our service charge before we start. No surprises later."],
];
export function Feats() {
  return (
    <Grid columns={{ minWidth: 300, max: 2 }} gap={3}>
      {FEATS.map(([ic, col, h, p]) => (
        <Card key={h} padding={5} className="tje-reveal">
          <HStack gap={3} align="start">
            <IconTile icon={I[ic]} color={col} />
            <VStack gap={1}><Heading level={3}>{h}</Heading><Text as="p" color="secondary">{p}</Text></VStack>
          </HStack>
        </Card>
      ))}
    </Grid>
  );
}

/* ---------------- trust numbers ---------------- */
const STAT_COLORS = ["orange", "green", "yellow", "blue"];
export function Stats() {
  const st = C.site.stats;
  if (!st?.items?.length) return null;
  return (
    <Band label="stats-h" className="tje-stats" gap={5}>
      <VStack gap={1} align="center">
        <Heading level={2} id="stats-h" justify="center" className="tje-h2">Trusted by thousands of applicants in Mumbai</Heading>
        <Text lang="mr" weight="semibold" className="tje-mr" justify="center">मुंबईतील हजारो अर्जदारांचा विश्वास</Text>
      </VStack>
      <Grid role="list" columns={{ minWidth: 200, max: 4 }} gap={3}>
        {st.items.map((it, i) => {
          const n = it.value === "years" ? C.years : Number(it.value), plus = it.value === "years" ? "" : "+";
          return (
            <Card role="listitem" key={it.label} padding={5}>
              <VStack gap={1} align="center">
                <IconTile icon={I[it.icon] || I.award} color={STAT_COLORS[i % 4]} size="lg" />
                <Text type="display-2" weight="bold" hasTabularNumbers justify="center" data-stat={n} data-suffix={plus} className="tje-stat-n">{C.inr.format(n)}{plus}</Text>
                <Text weight="semibold" justify="center">{it.label}</Text>
                <Text type="supporting" color="secondary" lang="mr" justify="center">{it.labelMr}</Text>
              </VStack>
            </Card>
          );
        })}
      </Grid>
      {st.asOf && <Text as="p" type="supporting" color="secondary" justify="center">From our centre's records, {st.asOf}.</Text>}
    </Band>
  );
}

/* ---------------- visit us ---------------- */
export function VisitPanel({ heading = 3 }) {
  return (
    <Card padding={5}>
      <VStack gap={4}>
        <VStack gap={2}>
          <HStack gap={2} align="center"><Icon icon={I.pin} color="warning" /><Heading level={heading}>Address</Heading></HStack>
          <Address />
          <Branches />
        </VStack>
        <VStack gap={2}>
          <HStack gap={2} align="center"><Icon icon={I.clock} color="warning" /><Heading level={heading}>Opening hours</Heading></HStack>
          <HoursTable />
        </VStack>
        <HStack gap={2} wrap="wrap">
          <CallButton variant="primary" size="md" label="Call" />
          <WaButton size="md" label="WhatsApp" />
        </HStack>
      </VStack>
    </Card>
  );
}

/* ---------------- FAQ ---------------- */
/** One question. Also rendered closed/open on its own for the class-swap table. */
export function FaqItem({ q, a, value }) {
  return (
    <Collapsible value={value} trigger={<Text weight="semibold">{q}</Text>} className="tje-faq-item">
      <Text as="p" color="secondary">{a}</Text>
    </Collapsible>
  );
}
export function Faq() {
  return (
    <Card padding={2} className="tje-faq" data-faq>
      <CollapsibleGroup type="multiple" hasDividers defaultValue={[]}>
        {C.faqs.map(([q, a], i) => <FaqItem key={q} q={q} a={a} value={String(i)} />)}
      </CollapsibleGroup>
    </Card>
  );
}

/* ---------------- banner carousel ---------------- */
export function Carousel({ list }) {
  if (!list.length) return null;
  const n = list.length;
  return (
    <VStack as="section" aria-roledescription="carousel" aria-label={`Highlights from ${C.site.name}`} className="tje-banners">
      <Wrap gap={2}>
        <Card padding={0} elevation="low" className="tje-car" data-carousel>
          <HStack gap={0} className="tje-car-track" role="group" aria-label="Banners" tabIndex={0}>
            {list.map((b, i) => (
              <figure key={b.name} className="tje-car-slide" role="group" aria-roledescription="slide" aria-label={`${i + 1} of ${n}`}>
                <img {...C.bannerImg(b, { eager: i === 0 })} />
              </figure>
            ))}
          </HStack>
          {n > 1 && <>
            <IconButton label="Previous banner" icon={<Icon icon={I.prev} />} elevation="med" className="tje-car-btn tje-car-prev" data-js />
            <IconButton label="Next banner" icon={<Icon icon={I.next} />} elevation="med" className="tje-car-btn tje-car-next" data-js />
          </>}
        </Card>
        {n > 1 && (
          <HStack gap={1} justify="center" align="center" className="tje-car-bar" data-js>
            {list.map((b, i) => <button key={b.name} type="button" className="tje-dot" aria-label={`Show banner ${i + 1}`} aria-current={i === 0 ? "true" : undefined} />)}
            <Button variant="ghost" size="sm" label="Pause" className="tje-car-pause" />
          </HStack>
        )}
      </Wrap>
    </VStack>
  );
}

/* ---------------- enquiry form → WhatsApp ---------------- */
export function EnquiryForm({ preset = "" }) {
  const sv = C.services;
  return (
    <VStack as="form" gap={4} data-enquiry action={`https://wa.me/${C.site.whatsapp}`} method="get" target="_blank" noValidate>
      <Grid columns={{ minWidth: 220, max: 2 }} gap={4}>
        <VStack gap={1}>
          <TextInput id="f-name" label="Your name" value="" htmlName="name" autoComplete="name" isRequired aria-describedby="e-name" />
          <Text type="supporting" id="e-name" className="tje-err" aria-live="polite" />
        </VStack>
        <VStack gap={1}>
          <TextInput id="f-phone" type="tel" label="Mobile number" value="" htmlName="phone" inputMode="tel" autoComplete="tel-national" isRequired
            placeholder="10-digit mobile" description="We reply on this number." aria-describedby="e-phone" />
          <Text type="supporting" id="e-phone" className="tje-err" aria-live="polite" />
        </VStack>
      </Grid>
      <Field label="Service" inputID="f-service">
        <select id="f-service" name="service" className="tje-select" defaultValue={preset}>
          <option value="">Choose a service</option>
          {sv.map((s) => <option key={s.slug}>{s.name}</option>)}
          <option>Something else</option>
        </select>
      </Field>
      <TextArea id="f-text" label="Message" isOptional value="" htmlName="text" rows={4} placeholder="For example: I need it for college admission." />
      <HStack gap={2} wrap="wrap">
        <Button type="submit" variant="whatsapp" size="lg" label="Send on WhatsApp" icon={<Icon icon={I.whatsapp} />} />
        <CallButton label={`Or call ${C.site.phoneDisplay}`} />
      </HStack>
      <Text as="p" type="supporting" color="secondary" data-form-msg aria-live="polite">Your details go straight to our WhatsApp. This website does not store them.</Text>
    </VStack>
  );
}

/* ---------------- document checklist (service pages) ---------------- */
export function DocCheck({ label, i, value = false }) {
  return <CheckboxInput label={label} value={value} htmlName={`d${i}`} className="tje-doc" />;
}
export function Checklist({ s }) {
  const n = s.documents.length;
  return (
    <Card padding={5} elevation="low" className="tje-checklist">
      <VStack as="form" gap={4} data-checklist data-slug={s.slug} data-name={s.name} aria-labelledby="docs-h">
        <HStack gap={2} justify="between" align="center" wrap="wrap">
          <HStack gap={2} align="center"><IconTile icon={I.list} color="blue" /><Heading level={2} id="docs-h" className="tje-h-sm">Documents you need</Heading></HStack>
          <Text type="supporting" color="secondary">{n} items</Text>
        </HStack>
        <VStack data-js className="no-print">
          <ProgressBar label={`0 of ${n} ready`} value={0} max={n} variant="success" className="tje-progress" />
        </VStack>
        <VStack as="ul" gap={1} className="tje-plain tje-docs">
          {s.documents.map((d, i) => <li key={i}><DocCheck label={d} i={i} /></li>)}
        </VStack>
        <HStack gap={2} wrap="wrap" data-js className="no-print">
          <Button variant="whatsapp" size="sm" label="Share list on WhatsApp" icon={<Icon icon={I.share} />} data-share />
          <Button size="sm" label="Print" icon={<Icon icon={I.print} />} data-print />
          <Button variant="ghost" size="sm" label="Clear ticks" icon={<Icon icon={I.reset} />} data-reset />
        </HStack>
        <Text as="p" type="supporting" color="secondary">
          {s.documentsNeedReview ? "Requirements differ by category and purpose. " : ""}Rules change from time to time. We confirm the final list for your case before you start collecting papers. Your ticks are saved only on this device.
        </Text>
      </VStack>
    </Card>
  );
}

/* ---------------- service facts (aside) ---------------- */
export function Facts({ s }) {
  return (
    <Card padding={4}>
      <MetadataList columns={2}>
        <MetadataListItem label="Documents">{s.documents.length} items</MetadataListItem>
        <MetadataListItem label="Fee">{s.fee != null ? `₹${Number(s.fee).toLocaleString("en-IN")}+` : "Ask us"}</MetadataListItem>
        <MetadataListItem label="Time">{s.processingTime || "Varies"}</MetadataListItem>
        <MetadataListItem label="Where">Worli centre</MetadataListItem>
      </MetadataList>
    </Card>
  );
}

/** Navy call-to-action card in the aside. */
export function CtaCard({ title, text, waHref }) {
  return (
    <Card padding={5} className="tje-cta">
      <VStack gap={3}>
        <Heading level={2} color="inherit" className="tje-h-sm">{title}</Heading>
        <Text as="p" color="inherit" className="tje-cta-p">{text}</Text>
        <VStack gap={2}>
          <WaButton href={waHref} size="lg" width="100%" />
          <CallButton size="lg" width="100%" className="tje-cta-call" />
        </VStack>
      </VStack>
    </Card>
  );
}

export function SmallVisit() {
  return (
    <Card padding={4}>
      <VStack gap={2}>
        <HStack gap={2} align="center"><Icon icon={I.pin} color="warning" /><Heading level={3}>Visit us</Heading></HStack>
        <Address oneLine />
        <StatusLine />
        <Link href={C.directions} {...ext}>Get directions</Link>
      </VStack>
    </Card>
  );
}

export function Related({ items }) {
  if (!items.length) return null;
  return (
    <Card padding={4}>
      <VStack gap={2}>
        <Heading level={3}>Related services</Heading>
        <List hasDividers edge="flush" density="compact">
          {items.map((r) => <ListItem key={r.slug} href={C.svcUrl(r)} label={r.name} endContent={<Icon icon={I.arrow} size="sm" color="secondary" />} />)}
        </List>
      </VStack>
    </Card>
  );
}

export { Wrap, Band, SectionHead, StatusLine, MapFacade, VisitPanel as Visit };
