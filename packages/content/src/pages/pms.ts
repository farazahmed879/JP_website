import type { Page } from "@jp/schemas";
import { img } from "../media";
import { contactBlock } from "./shared";

const p = (file: string) => img(`/assets/images/pms/${file}`);
const icon = (n: number, label: string) => ({ icon: p(`purpose-icon${n}.png`), label });

export const pmsPage: Page = {
  slug: "products/pool-management-system",
  seo: {
    title: "Pool Management System (PMS)",
    description:
      "A Shariah-compliant, fully automated pool and fund management system for Islamic banks: AAOIFI and SBP compliance, profit distribution, MDR and CRR automation.",
  },
  sections: [
    {
      id: "banner",
      type: "productBanner",
      crumbs: ["Products", "Pool Management System"],
      variant: "whiteText pmsbanner",
      background: "/assets/images/pms/pms-banner.jpg",
      infoClass: "pms",
      eyebrow: "Shariah Compliant Fully Automated",
      title: "POOL MANAGEMENT SYSTEM",
      byline: "Jami Partners",
    },
    {
      id: "nav",
      type: "productNav",
      items: [
        { target: "market", label: "Market Gap" },
        { target: "overview", label: "Pool Management System Overview" },
        { target: "core", label: "Core Capabilities" },
      ],
    },
    {
      id: "market",
      type: "marketGap",
      anchor: "market",
      eyebrow: "Market Gap",
      heading:
        "Most systems/software available in the market lack below mentioned regulatory compliance",
      bulletIcon: p("remove-square.png"),
      points: [
        "Involve manual intervention in designing weightage",
        "Not having account wise multiple Pool/Fund Management",
        "Lack hybrid (Product + Account wise) Pool/Fund Management",
        "No option for Grouping of Accounts",
        "Not having Daily Pool/Fund Balance Sheet Management",
        "Absence of Assets Transfer Memorandum/Register",
        "Lack of Regulatory Compliance internal controls",
        "Lack of Shariah Compliance internal controls",
      ],
      quoteImage: p("quote-image.jpg"),
      quoteTitle: "Must Have a Shariah Compliant Fully Automated Pool / Fund Management Solution",
      quoteText:
        "Majority players of the Islamic Banking industry are **non-compliant or partially compliant** to the SBP regulation.",
    },
    {
      id: "overview",
      type: "purpose",
      anchor: "overview",
      eyebrow: "Purpose-Built for Pool Management & Governance",
      heading:
        "An end-to-end system that brings **Structure, Automation, and Regulatory Control** to pooled finance",
      text: "Our PMS replaces disconnected tools and manual oversight with a purpose-built pool management system. By combining automated calculations, controlled asset flows, and real-time visibility, it closes critical governance gaps while supporting Shariah Compliance and Operational Scalability.",
      image: p("purpose-image.png"),
      items: [
        icon(1, "Reconciliation Controls"),
        icon(2, "Interactive Dashboard"),
        icon(3, "Weightage Designing"),
        icon(4, "Shariah Standards"),
        icon(5, "Transfer of Assets"),
        icon(6, "Profit & Loss Distribution"),
        // The live page reuses icon 1 here.
        icon(1, "Grouping of Accounts"),
        icon(8, "Chart of Accounts"),
        icon(9, "Shariah Compliance"),
        icon(10, "Multiple Investments"),
        icon(11, "Financial Adjustments"),
        icon(12, "Balance Sheet Management"),
      ],
    },
    {
      id: "core",
      type: "coreBenefits",
      anchor: "core",
      eyebrow: "Core Capabilities and Operational Benefits",
      heading:
        "The platform brings **Structure, Automation,** and **Governance** to Shariah-Compliant Pool Management across its full lifecycle",
      text: "The following capabilities demonstrate how PMS enables controlled pool operations, automated calculations, and transparent oversight through a single governed system.",
      boxes: [
        {
          column: "col-sm-7",
          boxClass: "pmsBox-1",
          image: p("pms-img1.png"),
          title: "Shariah Standard \n(AAOIFI) Compliance",
          paragraphs: [
            "PMS, a software solution designed specifically to meet the rigorous requirements of the Accounting and Auditing Organization for Islamic Financial Institutions (AAOIFI).",
            "Seamlessly handle profit and loss sharing arrangements in line with Shariah guidelines.",
          ],
        },
        {
          column: "col-sm-5",
          boxClass: "pmsBox-2",
          image: p("pms-img2.png"),
          title: "Regulatory Compliance",
          paragraphs: [
            "PMS is meticulously crafted to meet the stringent regulatory requirements set forth by central banks globally.",
            "Our software ensures that your institution adheres to all applicable laws, guidelines, and standards, mitigating the risk of non-compliance and potential penalties.",
          ],
        },
        {
          column: "col-sm-3",
          boxClass: "pmsBox-3",
          image: p("pms-img3.png"),
          title: "Chart of Accounts \nManagement",
          paragraphs: [
            "PMS can streamline your chart of account management, ensure compliance with Shariah principles, and enhance the efficiency of your financial operations.",
          ],
        },
        {
          column: "col-sm-4 hideMobile",
          boxClass: "pmsBox-4",
          image: p("pms-img4.png"),
          paragraphs: [],
        },
        {
          column: "col-sm-5",
          boxClass: "pmsBox-5",
          image: p("pms-img5.png"),
          title: "Multiple Investment \nPools Management",
          paragraphs: [
            "PMS offer specialized functionalities to manage multiple investment pools in compliance with Islamic finance principles, ensuring transparency, accuracy, and adherence to Shariah law.",
          ],
        },
        {
          column: "col-sm-4",
          boxClass: "pmsBox-7",
          image: p("pms-img7.png"),
          title: "Reconciliation Controls",
          paragraphs: [
            "PMS comprehensive automated reconciliation capability mitigate overlapping of investment funds for multiple Islamic deposit pools.",
          ],
        },
        {
          column: "col-sm-4 hideMobile",
          boxClass: "pmsBox-8",
          image: p("pms-img8.png"),
          paragraphs: [],
        },
        {
          column: "col-sm-4",
          boxClass: "pmsBox-6",
          image: p("pms-img6.png"),
          title: "Balance Sheet Management",
          paragraphs: [
            "PMS robust segregation of funds functionality (Balance Sheet Management) allow tracking of investments across multiple pools ensuring Shariah compliance and transparency.",
          ],
        },
        {
          column: "col-sm-8 offset-4",
          boxClass: "pmsBox-9",
          image: p("pms-img9.png"),
          title: "Islamic MDR Management",
          paragraphs: [
            "Robust MDR Management functionality compliant to the SBP's circular “IFPD Circular No. 09 of 2024”, where Islamic banks require to implement a system that automatically calculates the weighted average yield of financing pools and ensures saving depositors receive at least 75% of the pool yield.",
          ],
        },
        {
          column: "col-sm-7",
          boxClass: "pmsBox-10",
          image: p("pms-img10.png"),
          title: "Grouping & Tagging of Liability Accounts",
          paragraphs: [
            "PMS unique feature of deposit accounts grouping allow to configure different types of group deposit accounts according to Islamic financial principles.",
            "To facilitates integrated profit-sharing mechanisms within group deposit accounts, ensuring accurate distribution",
          ],
        },
        {
          column: "col-sm-5",
          boxClass: "pmsBox-11",
          image: p("pms-img11.png"),
          title: "Automated CRR Calculation",
          paragraphs: [
            "PMS automated CRR calculation functionality is in compliance and aligns with SBP's liquidity and transparency mandates, as stated below:",
            "**Cash Reserve Requirement (CRR) funds must be included in the pool financed by deposits subject to CRR.**",
          ],
        },
        {
          column: "col-sm-4",
          boxClass: "pmsBox-12",
          image: p("pms-img12.png"),
          title: "Shariah Compliance",
          paragraphs: [
            "PMS internal controls effectively manage investment pools in compliance to Shariah and regulatory requirements.",
            "Capable of generating detailed reports on profit and loss distribution for Shariah compliance review.",
          ],
        },
        {
          column: "col-sm-3 hideMobile",
          boxClass: "pmsBox-13",
          image: p("pms-img13.png"),
          paragraphs: [],
        },
        {
          column: "col-sm-8 offset-4 mobile-mb-0",
          boxClass: "pmsBox-14",
          image: p("pms-img14.png"),
          title: "Grouping & Tagging of Liability Accounts",
          paragraphs: [
            "PMS unique feature of deposit accounts grouping allow to configure different types of group deposit accounts according to Islamic financial principles.",
            "To facilitates integrated profit-sharing mechanisms within group deposit accounts, ensuring accurate distribution",
          ],
        },
      ],
      halfBoxes: [
        {
          column: "col-sm-6",
          boxClass: "pmsHalfBoxArea",
          image: p("pms-img15.png"),
          title: "Financial Adjustments",
          paragraphs: [
            "PMS allow ad-hoc financial adjustments to Chart of Accounts within strict internal control environment in compliance to approved Islamic accounting & auditing standards, Shariah and regulatory framework.",
          ],
        },
        {
          column: "col-sm-6",
          boxClass: "pmsHalfBoxArea halfSecondBox",
          image: p("pms-img16.png"),
          title: "Interactive Dashboard",
          paragraphs: [
            "PMS dashboard visualize financial data through intuitive graphs and charts. Comparison of different investment pools and view historical performances.",
            "Customized and detailed reporting tool support informed decision-making and strategic planning.",
          ],
        },
      ],
    },
    contactBlock,
  ],
};
