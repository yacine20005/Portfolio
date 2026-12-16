import type React from "react"

export interface NavLink {
    name: string;
    href: string;
    id: string;
}

export interface AboutData {
    title: string;
    paragraphs: string[];
}

export interface SkillCategory {
    name: string;
    skills: string[];
}

export interface SkillsData {
    title: string;
    categories: SkillCategory[];
}

export interface ReportStatic {
    slug: string;
    year: string;
    pages: { fr: number; en: number };
    hasSlides: boolean;
    tags: string[];
}

export interface Report extends ReportStatic {
    title: string;
    question: string;
    context: string;
    result: { value: string; label: string };
}

export interface ReportsData {
    title: string;
    intro: string;
    read: string;
    otherLanguage: string;
    slides: string;
    pagesUnit: string;
    reports: Report[];
}

export interface ExperiencePeriod {
    /** "YYYY-MM" */
    start: string;
    /** "YYYY-MM", or null while ongoing. */
    end: string | null;
    kind: 'study' | 'work';
}

export interface Experience {
    period: ExperiencePeriod;
    /** Name shown large on the timeline. */
    short: string;
    title: string;
    role: string;
    description: string;
    link?: {
        text: string;
        href: string;
    };
}

export interface ExperienceData {
    title: string;
    labels: { since: string; now: string; study: string; work: string; workStudy: string };
    experiences: Experience[];
}

export interface ContactMethod {
    name: string;
    href: string;
    buttonText: string;
}

export interface ContactData {
    title: string;
    subtitle: string;
    contacts: ContactMethod[];
}

export interface FooterData {
    name: string;
    title: string;
    copyright: string;
}

export interface FeaturedProjectTheme {
    gradientFrom: string;
    gradientVia: string;
    gradientTo: string;
    textColor: string;
    accentColor: string;
    border: string;
    tagBackground: string;
    tagColor: string;
    tagBorder: string;
}

export interface FeaturedProject {
    title: string;
    tagline: string;
    tags: string[];
    icon: React.ReactNode;
    link: string;
    theme: FeaturedProjectTheme;
}

export interface FeaturedProjectsData {
    title: string;
    projects: FeaturedProject[];
}

export interface WebsitesProject {
    title: string;
    description: string;
    imagePath: string;
    /** Full-page capture, scrolled inside the window. */
    screenPath: string;
    link: string;
    available?: boolean;
}

export interface WebsitesData {
    title: string;
    projects: WebsitesProject[];
}
