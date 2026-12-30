import type { Page } from "@jp/schemas";
import { img } from "../media";
import { caseStudiesBlock, contactBlock } from "./shared";

const about = (n: number) => img(`/assets/images/about/image-${n}.svg`);

export const companyPage: Page = {
  slug: "our-company",
  seo: {
    title: "Our Company",
    description:
      "Founded in 2019, Jami Partners is a trusted technology execution partner for enterprises, startups and consulting firms: our story, values and shared beliefs.",
  },
  sections: [
    {
      id: "banner",
      type: "pageBanner",
      variant: "whiteText righBg",
      background: "/assets/images/banners/about.jpg",
      breadcrumb: { label: "Our Company" },
      column: "col-sm-6",
      alignCenter: true,
      eyebrow: "Strategy to Execution - Your Trusted Execution Partner",
      title: "Delivering technology solutions to help businesses scale and innovate.",
      text: "At Jami Partners, we take your vision and turn it into\n reality through cutting-edge technology, agile\n development, and high-performance teams.",
    },
    {
      id: "story",
      type: "storyValues",
      eyebrow: "Our Story - The Evolution of Jami Partners",
      heading:
        "Jami Partners was founded in 2019 with a mission to transform execution in the technology landscape. What began as a focused effort to deliver software solutions has now evolved into a full-scale execution powerhouse, enabling businesses to scale, integrate, and optimize their operations.",
      text: "Over the years, we've refined our approach, expanded our reach, and built a reputation for delivering complex technology projects with precision. Today, Jami Partners stands as a trusted execution partner for enterprises, startups, and consulting firms worldwide.",
      valuesTitle: "Our  Values",
      values: [
        {
          icon: img("/assets/images/about-green-icon1-w.png"),
          title: "Passion",
          text: "We bring energy, curiosity and commitment to everything we do. We take pride in solving complex challenges, embracing innovation and continuously pushing ourselves to create meaningful outcomes.",
        },
        {
          icon: img("/assets/images/about-green-icon2-w.png"),
          title: "Partnership",
          text: "We build trusted relationships with our clients, partners and each other. By listening, collaborating and working as one team, we create solutions and outcomes that deliver lasting value.",
        },
        {
          icon: img("/assets/images/about-green-icon3-w.png"),
          title: "Performance",
          text: "We are driven by outcomes and hold ourselves accountable for delivering excellence. We set high standards, execute with purpose and continually strive to achieve measurable results.",
        },
      ],
    },
    {
      id: "beliefs",
      type: "beliefs",
      // Commented out on the live site; kept so it can be switched back on.
      hidden: true,
      eyebrow: "Our 12 Shared Beliefs",
      items: [
        { title: "Productivity", text: "Our productivity\nmakes a difference" },
        { title: "Growth", text: "We are all here to grow" },
        { title: "Performance", text: "Delivery is the minimum performance" },
        { title: "Effectiveness", text: "Be effective, not just\nright or wrong" },
        { title: "Partnership", text: "We are all leaders, we are all partners" },
        { title: "Time", text: "Time is the biggest\nasset" },
        { title: "Scale", text: "Standardize to scale" },
        { title: "End User", text: "Never lose the end user" },
        { title: "Learn", text: "Learning is a conscious\nthing" },
        { title: "-", text: "-" },
        { title: "-", text: "-" },
        { title: "-", text: "-" },
      ],
    },
    {
      id: "principles",
      type: "principles",
      eyebrow: "Shared beliefs and principles",
      heading:
        "At Jami Partners we groom and nurture our culture on a \nset of shared beliefs and principles",
      columns: [
        [
          { icon: about(1), title: "Productivity", text: "Our productivity makes a difference" },
          { icon: about(2), title: "Effectiveness", text: "Be effective, not just right or wrong" },
          { icon: about(3), title: "Scale", text: "Standardize to scale" },
        ],
        [
          { icon: about(4), title: "Growth", text: "We are all here to grow" },
          { icon: about(5), title: "Partnership", text: "We are all leaders, we are all partners" },
          { icon: about(6), title: "End User", text: "Never lose the end user" },
        ],
        [
          { icon: about(7), title: "Performance", text: "Delivery is the minimum performance" },
          { icon: about(8), title: "Time", text: "Time is the biggest asset" },
          { icon: about(9), title: "Learn", text: "Learning is a conscious thing" },
        ],
      ],
    },
    {
      id: "why-work",
      type: "whyWork",
      eyebrow: "Why Work with Jami Partners",
      heading:
        "We stand on the two pillars which are; Our \n**360-degree engineering** approach in technology development combined with our holistic approach in resource augmentation. The dual effect enable us to offer **unprecedented value** in our projects as execution partners.",
      text: "At Jami Partners we consistently learn and review effective engineering practices and we apply them in our projects with the big picture end goal in sight. Our resource augmentation model seeks effectiveness learning from prevailing models where we apply the best of different models offering a holistic approach .",
      accordionTitle: "We Partner to Serve",
      items: [
        {
          title: "Enterprises",
          points: [
            "Reduced High Fixed OPEX - Improved Internal vs External Balance",
            "Scale Technology Teams - Software Factory Model",
            "Faster Transformation to Modern Tech",
          ],
        },
        {
          title: "Technology Vendors",
          points: [
            "Trusted, Trained & Growing Teams",
            "Increased Capacity, Delivery Faster",
            "We Deliver While You Innovate",
          ],
        },
        {
          title: "Startups",
          points: [
            "You Focus on Business, We Deliver on Technology",
            "Efficient Phased Technology Spending",
            "True Agile Development",
          ],
        },
        {
          title: "Consulting Firms",
          points: [
            "All Along Partner - Presales, Execution, Support",
            "Dependable Delivery Models",
            "Domain & Industry Focused Teams",
          ],
        },
      ],
    },
    {
      id: "services",
      type: "serviceAccordion",
      heading: "Tailored execution across technology, platforms, and teams",
      text: "We deliver end-to-end execution solutions through three core service categories—Technology Development, Platform Implementations, and Resource Augmentation—ensuring businesses achieve seamless scalability and operational efficiency.",
      items: [
        {
          icon: img("/assets/images/bor-tab-icon1.png"),
          title: "Technology Development",
          summary: "Building Future-Ready Solutions Through Innovation and Engineering.",
          points: [
            "Application Development",
            "LSEG Integrations",
            "Mobile Development",
            "Platform Development",
            "AI Applications",
            "E-Commerce Solutions",
            "Fintech Platforms",
            "Design Studio",
            "Cloud and Infrastructure",
          ],
        },
        {
          icon: img("/assets/images/bor-tab-icon2.png"),
          title: "Platform Implementations",
          summary: "Optimizing Business Operations with Seamless System Integrations.",
          points: [
            "Salesforce Implementation",
            "Odoo ERP",
            "OutSystems",
            "Zoho Solutions",
            "Drupal Development",
            "MS Dynamics",
            "Managed DevOps",
            "DevOps",
          ],
        },
        {
          icon: img("/assets/images/bor-tab-icon3.png"),
          title: "Resource Augmentation",
          summary: "Enhancing Teams with Expert Talent and Operational Support.",
          points: [
            "Team Outsourcing",
            "Role-Based Hiring",
            "Resource Outsourcing",
            "Managed Services",
            "Tech & Tools Deployment",
          ],
        },
      ],
    },
    caseStudiesBlock,
    contactBlock,
  ],
};
