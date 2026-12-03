// Small shared building blocks, all made of Astryx components.
import { VStack } from "@astryxdesign/core/VStack";
import { HStack } from "@astryxdesign/core/HStack";
import { Heading } from "@astryxdesign/core/Heading";
import { Text } from "@astryxdesign/core/Text";
import { Button } from "@astryxdesign/core/Button";
import { Link } from "@astryxdesign/core/Link";
import { Icon } from "@astryxdesign/core/Icon";
import { Card } from "@astryxdesign/core/Card";
import { Center } from "@astryxdesign/core/Center";
import { StatusDot } from "@astryxdesign/core/StatusDot";
import { Banner } from "@astryxdesign/core/Banner";
import { Breadcrumbs, BreadcrumbItem } from "@astryxdesign/core/Breadcrumbs";
import { Table, TableBody, TableRow, TableCell } from "@astryxdesign/core/Table";
import { C, cx, ext } from "./ctx.js";
import { I } from "./icons.jsx";

/** Page-width column: max 70rem (1120px), centred, with responsive side padding (site.css). */
export function Wrap({ children, gap = 6, className, ...p }) {
  return <VStack gap={gap} className={cx("tje-wrap", className)} {...p}>{children}</VStack>;
}

/** A full-width page band (one <section>), optionally on the surface colour. */
export function Band({ id, label, alt, className, gap = 6, children }) {
  return (
    <VStack as="section" id={id} aria-labelledby={label} className={cx("tje-band", alt && "tje-band-alt", className)}>
      <Wrap gap={gap}>{children}</Wrap>
    </VStack>
  );
}

export function SectionHead({ kicker, title, id, intro, end }) {
  return (
    <HStack gap={4} wrap="wrap" justify="between" align="end">
      <VStack gap={1.5}>
        {kicker && <Text type="label" className="tje-kicker">{kicker}</Text>}
        <Heading level={2} id={id} textWrap="balance" className="tje-h2">{title}</Heading>
      </VStack>
      {intro && <Text as="p" color="secondary" className="tje-measure">{intro}</Text>}
      {end}
    </HStack>
  );
}

/** A coloured square behind an icon (Card colour variant + matching Icon colour). */
export function IconTile({ icon, color = "blue", size = "md" }) {
  return (
    <Card variant={color} padding={size === "lg" ? 2 : 1.5} className="tje-tile">
      <Icon icon={icon} color={color} size={size} />
    </Card>
  );
}

export function WaButton({ href = C.waGeneral, label = "WhatsApp us", size = "lg", ...p }) {
  return <Button variant="whatsapp" size={size} label={label} href={href} icon={<Icon icon={I.whatsapp} />} {...ext} {...p} />;
}

export function CallButton({ label = `Call ${C.site.phoneDisplay}`, variant = "secondary", size = "lg", ...p }) {
  return <Button variant={variant} size={size} label={label} href={C.tel} icon={<Icon icon={I.phone} />} {...p} />;
}

/** "Open now · closes 7 pm": the dot and text are filled in by app.js (India time); the HTML has the plain hours. */
export function StatusLine() {
  return (
    <HStack gap={1.5} align="center" data-status className="tje-status">
      <StatusDot variant="neutral" label="Opening hours" />
      <Text color="secondary" weight="medium" data-status-text>{C.hoursSummary}</Text>
    </HStack>
  );
}

export function Notice() {
  const s = C.site;
  return (
    <Banner
      status="info"
      collapsible={false}
      title={`${s.name} is a private facilitation centre, not a government office.`}
      description={`We help you prepare and file applications. Government fees are charged as per the official rate, plus our service charge${s.centreId ? `. Centre ID: ${s.centreId}` : ""}.`}
    />
  );
}

export function Address({ withName = false, oneLine = false, color }) {
  const a = C.site.address;
  if (oneLine) return <Text as="p" color={color}>{a.line1}, {a.line2}, {a.locality} {a.postalCode}</Text>;
  return (
    <address className="tje-addr">
      <Text as="p" color={color}>{withName && <>{C.site.name}<br /></>}{a.line1},<br />{a.line2},<br />{a.locality}, {a.city} {a.postalCode}</Text>
    </address>
  );
}

export function Branches() {
  return C.branches.map((b) => (
    <VStack key={b.name} gap={0.5} className="tje-branch">
      <Text weight="semibold">{b.name}</Text>
      <Text color="secondary">{b.line1}, {b.locality}, {b.city} {b.postalCode}</Text>
    </VStack>
  ));
}

/** Opening hours. app.js marks today's row (rows are in site.json order, Monday first). */
export function HoursTable() {
  return (
    <VStack gap={1.5}>
      <Table density="compact" aria-label="Opening hours" className="tje-hours">
        <TableBody>
          {C.site.hours.week.map((d) => (
            <TableRow key={d.day} data-day={d.day}>
              <TableCell>{d.day}</TableCell>
              <TableCell className="tje-hours-t">{d.open ? `${C.nice(d.open)} – ${C.nice(d.close)}` : "Closed"}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      {!C.site.hours.confirmed && <Text type="supporting" color="secondary">Hours are being confirmed. Please call before visiting.</Text>}
    </VStack>
  );
}

/** Map facade: no Google request until someone asks for the map (app.js swaps in the iframe). */
export function MapFacade() {
  const a = C.site.address;
  return (
    <Card padding={0} className="tje-map" data-map-box>
      <Center padding={6} className="tje-map-in">
        <VStack gap={3} align="center">
          <IconTile icon={I.pin} color="orange" size="lg" />
          <VStack gap={0.5} align="center">
            <Text weight="semibold" justify="center">{a.locality}, {a.city} {a.postalCode}</Text>
            <Text type="supporting" color="secondary" justify="center">Near Kasturba Gandhi Nagar</Text>
          </VStack>
          <HStack gap={2} wrap="wrap" justify="center">
            <Button variant="primary" label="Get directions" href={C.directions} icon={<Icon icon={I.nav} />} {...ext} />
            <Button label="Show map here" data-map={C.mapEmbed} />
          </HStack>
        </VStack>
      </Center>
    </Card>
  );
}

export function Crumbs({ items }) {
  return (
    <Breadcrumbs variant="supporting">
      {items.map(([t, h], i) => (
        <BreadcrumbItem key={h} href={i < items.length - 1 ? h : undefined} isCurrent={i === items.length - 1}>{t}</BreadcrumbItem>
      ))}
    </Breadcrumbs>
  );
}

/** Heading block for every inner page. */
export function PageHead({ crumbs, title, mr, lede, children }) {
  return (
    <VStack as="section" className="tje-phead">
      <Wrap gap={4}>
        {crumbs && <Crumbs items={crumbs} />}
        <VStack gap={1}>
          <Heading level={1} type="display-3" textWrap="balance">{title}</Heading>
          {mr && <Text lang="mr" size="lg" weight="semibold" className="tje-mr">{mr}</Text>}
        </VStack>
        {lede && <Text as="p" size="lg" color="secondary" className="tje-measure">{lede}</Text>}
        {children}
      </Wrap>
    </VStack>
  );
}

/** Text link to WhatsApp with the general greeting. */
export function WaLink({ children = "Ask us on WhatsApp", href = C.waGeneral }) {
  return <Link href={href} {...ext}>{children}</Link>;
}
