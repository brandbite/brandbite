// -----------------------------------------------------------------------------
// @file: app/tools/page.tsx
// @purpose: Every free brandbite tool on one public page, in the same three
//           groups the footer shows, each as the picture card it has inside
//           the dashboard. The footer's "Explore all tools" leads
//           here. No account is needed for any of them.
// -----------------------------------------------------------------------------

import type { Metadata } from "next";
import Link from "next/link";

import { StudioShell } from "@/components/colors/studio/studio-shell";
import { JsonLd } from "@/components/seo/json-ld";
import { CardArt } from "@/components/tools/card-art";
import { TOOL_ICONS } from "@/components/tools/tool-icons";
import { pageMetadata } from "@/lib/seo/metadata";
import { breadcrumbJsonLd } from "@/lib/seo/structured-data";
import { cardArtById } from "@/lib/tools/card-art";
import { PUBLIC_TOOL_GROUPS } from "@/lib/tools/public-tools";

const PAGE = {
  name: "Free Tools",
  path: "/tools",
  description:
    "Free design and marketing tools from brandbite: color palettes, mockups, image resizing and converting, QR codes, email signatures, newsletters, briefs and more. No sign-up.",
};

export const metadata: Metadata = pageMetadata({
  title: "Free Design and Marketing Tools",
  description: PAGE.description,
  path: PAGE.path,
});

const TOOL_COUNT = PUBLIC_TOOL_GROUPS.reduce((sum, group) => sum + group.tools.length, 0);

export default function ToolsPage() {
  return (
    <StudioShell
      label="FREE TOOLS"
      nav={null}
      title="Find your next"
      accent="creative shortcut."
      blurb={`${TOOL_COUNT} free tools for your brand, your images and your words. No sign-up needed.`}
      ctaHeading="Tools get you started."
      ctaHeadingAccent="A team gets it done."
      ctaBlurb="Need the design itself? Send a request to brandbite and get it on one subscription."
    >
      <JsonLd data={[breadcrumbJsonLd([{ name: PAGE.name, path: PAGE.path }])]} />

      {PUBLIC_TOOL_GROUPS.map((group) => {
        const headingId = `tools-${group.id}`;
        return (
          <section key={group.id} aria-labelledby={headingId}>
            <h2 id={headingId} className="text-2xl leading-8 font-semibold">
              {group.title}
            </h2>
            <p className="mt-1 text-base leading-6 text-[var(--cs-muted)]">{group.note}</p>
            <ul className="mt-5 grid grid-cols-3 gap-6 max-[1023px]:grid-cols-2 max-[1023px]:gap-4 max-[639px]:grid-cols-1">
              {group.tools.map((item) => {
                const Icon = TOOL_ICONS[item.icon];
                return (
                  <li key={item.id}>
                    {/* The same card a tool has inside the dashboard: its picture on its own tone. */}
                    <Link
                      href={item.href}
                      className="group flex h-full flex-col rounded-2xl border border-[#E8E4DF] bg-white transition-[border-color,box-shadow] duration-200 hover:border-[#FFB899] hover:shadow-[0_6px_20px_rgba(37,37,37,0.04)]"
                    >
                      <CardArt
                        art={cardArtById(item.id)}
                        icon={<Icon width={32} height={32} />}
                        sizes="(min-width: 1024px) 380px, (min-width: 640px) 50vw, 100vw"
                        className="m-3 mb-0 aspect-[5/2]"
                      />
                      <span className="flex flex-1 flex-col px-6 pt-4 pb-6">
                        <span className="block text-lg leading-[26px] font-semibold">
                          {item.label}
                        </span>
                        <span className="mt-1 block flex-1 text-sm leading-[22px] text-[var(--cs-muted)]">
                          {item.description}
                        </span>
                        <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-[#C2410C]">
                          Open tool
                          <span aria-hidden="true">→</span>
                        </span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </section>
        );
      })}
    </StudioShell>
  );
}
