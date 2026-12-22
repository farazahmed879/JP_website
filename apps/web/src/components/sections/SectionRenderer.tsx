import type { Section, SectionOf, SectionType } from "@jp/schemas";
import { Fragment, type ComponentType } from "react";
import { CaseStudies } from "./CaseStudies";
import { ClientGrid } from "./ClientGrid";
import { ClientLogos } from "./ClientLogos";
import { Beliefs, Principles, ServiceAccordion, StoryValues, WhyWork } from "./Company";
import { ContactBlock } from "./ContactBlock";
import { ContactPageForm } from "./ContactPageForm";
import { Cta } from "./Cta";
import { CustomBlock, SectionExtraItems } from "./CustomBlock";
import { FocusBanner } from "./FocusBanner";
import { HeroSlider } from "./HeroSlider";
import { IntroPillars } from "./IntroPillars";
import { JoinTeam } from "./JoinTeam";
import { PageBanner } from "./PageBanner";
import { PartnersNetwork } from "./PartnersNetwork";
import { Practices } from "./Practices";
import { ProductBanner } from "./ProductBanner";
import { ProductNav } from "./ProductNav";
import {
  ChallengeCards,
  CoreBenefits,
  FaceFeatures,
  FingerprintFeatures,
  IdcServices,
  ImageBlock,
  LogoRow,
  MarketGap,
  ModuleCards,
  OcrFeatures,
  ProductIntro,
  ProductStats,
  Purpose,
} from "./Products";
import {
  ServiceCategoryGradient,
  ServiceCategoryHero,
  ServiceExecutionModels,
  ServiceSplitCta,
  ServiceStrategyBanner,
  ServiceSubServices,
} from "./ServiceCategory";
import {
  ServiceBestPractices,
  ServiceCapabilities,
  ServiceChallenges,
  ServiceCtaBanner,
  ServiceFaqs,
  ServiceHero,
  ServiceProcess,
  ServiceWhyPillars,
} from "./ServiceDetail";
import { ServiceTabs } from "./ServiceTabs";
import { hashCss, safeKey, sectionResponsiveCss, withResponsiveKeys } from "./responsiveCss";

/** Props every section component receives; `path` is the page URL (breadcrumbs link to it). */
type SectionProps<T extends SectionType> = {
  section: SectionOf<T>;
  path: string;
  preview?: boolean;
};

/** Section `type` -> component. Adding a section type = schema + component + one line here. */
const REGISTRY: { [T in SectionType]: ComponentType<SectionProps<T>> } = {
  // shared
  caseStudies: CaseStudies,
  clientLogos: ClientLogos,
  contactBlock: ContactBlock,
  cta: Cta,
  pageBanner: PageBanner,
  focusBanner: FocusBanner,
  // home
  heroSlider: HeroSlider,
  introPillars: IntroPillars,
  practices: Practices,
  partnersNetwork: PartnersNetwork,
  joinTeam: JoinTeam,
  customBlock: CustomBlock,
  // services
  serviceTabs: ServiceTabs,
  serviceHero: ServiceHero,
  serviceWhyPillars: ServiceWhyPillars,
  serviceCtaBanner: ServiceCtaBanner,
  serviceChallenges: ServiceChallenges,
  serviceCapabilities: ServiceCapabilities,
  serviceBestPractices: ServiceBestPractices,
  serviceProcess: ServiceProcess,
  serviceFaqs: ServiceFaqs,
  serviceCategoryHero: ServiceCategoryHero,
  serviceSubServices: ServiceSubServices,
  serviceCategoryGradient: ServiceCategoryGradient,
  serviceSplitCta: ServiceSplitCta,
  serviceExecutionModels: ServiceExecutionModels,
  serviceStrategyBanner: ServiceStrategyBanner,
  // clients & partners
  clientGrid: ClientGrid,
  // our company
  storyValues: StoryValues,
  beliefs: Beliefs,
  principles: Principles,
  whyWork: WhyWork,
  serviceAccordion: ServiceAccordion,
  // contact us
  contactPageForm: ContactPageForm,
  // products
  productBanner: ProductBanner,
  productNav: ProductNav,
  productIntro: ProductIntro,
  logoRow: LogoRow,
  moduleCards: ModuleCards,
  challengeCards: ChallengeCards,
  fingerprintFeatures: FingerprintFeatures,
  faceFeatures: FaceFeatures,
  imageBlock: ImageBlock,
  ocrFeatures: OcrFeatures,
  productStats: ProductStats,
  marketGap: MarketGap,
  purpose: Purpose,
  coreBenefits: CoreBenefits,
  idcServices: IdcServices,
};

/** Sections that render `section.extraItems` directly inside their own content column. */
const INLINE_EXTRA_SECTIONS = new Set<SectionType>([
  "customBlock",
  "productStats",
  "productIntro",
  "purpose",
  "introPillars",
  "partnersNetwork",
]);

/**
 * `markers` (live preview only): an empty marker element before each section, carrying the
 * section's position in the page, so the preview can scroll to and highlight it.
 */
export function SectionRenderer({
  sections,
  path,
  markers = false,
}: {
  sections: Section[];
  path: string;
  markers?: boolean;
}) {
  return sections.map((section, i) => {
    if (section.hidden) return null;
    const Component = REGISTRY[section.type] as ComponentType<{
      section: Section;
      path: string;
      preview?: boolean;
    }>;
    // Size & position set per device (desktop / tablet / mobile) becomes real media-query CSS.
    const css = sectionResponsiveCss(section.id, section.componentStyles, markers);
    const keyed = withResponsiveKeys(section);
    const hasFallbackExtras =
      !INLINE_EXTRA_SECTIONS.has(section.type) &&
      Array.isArray(section.extraItems) &&
      section.extraItems.length > 0;
    const rendered = (
      <div data-jp-sec={safeKey(section.id)} className="jp-sec-wrap">
        <Component key={section.id} section={keyed} path={path} preview={markers} />
        {hasFallbackExtras && (
          <div className="jp-sec-extras">
            <div className="container">
              <div className="jp-flex-col">
                <SectionExtraItems
                  items={section.extraItems}
                  componentStyles={keyed.componentStyles}
                  layerOrder={section.layerOrder}
                  preview={markers}
                />
              </div>
            </div>
          </div>
        )}
      </div>
    );
    const body = css ? (
      <>
        <style href={`jp-r-${safeKey(section.id)}-${hashCss(css)}`} precedence="default">
          {css}
        </style>
        {rendered}
      </>
    ) : (
      rendered
    );
    return (
      <Fragment key={section.id + i}>
        {markers && <div className="jp-pv-mark" data-pv-section={i} data-pv-type={section.type} />}
        {body}
      </Fragment>
    );
  });
}
