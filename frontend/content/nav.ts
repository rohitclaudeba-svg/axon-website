import type { NavLink } from "./types";

export const primaryNav: NavLink[] = [
  { label: "Home", href: "/" },
  { label: "Services", href: "/services" },
  { label: "Rehabilitation", href: "/rehabilitation" },
  { label: "Blogs & Media", href: "/gallery" },
  { label: "About AXON", href: "/about" },
];

export const footerServiceLinks: NavLink[] = [
  { label: "Speech Therapy", href: "/services/speech-therapy-thiruvallur" },
  { label: "Occupational Therapy", href: "/services/occupational-therapy-thiruvallur" },
  { label: "Physiotherapy", href: "/services/physiotherapy-thiruvallur" },
  { label: "Special Education", href: "/services/special-education-thiruvallur" },
  { label: "Behavioral Therapy", href: "/services/behavioral-therapy-thiruvallur" },
  { label: "Social & Communication Groups", href: "/services/social-communication-groups-thiruvallur" },
  { label: "School Readiness", href: "/services/school-readiness-thiruvallur" },
  { label: "Play Groups", href: "/services/play-groups-thiruvallur" },
];

export const footerProgramLinks: NavLink[] = [
  { label: "Pediatric Rehabilitation", href: "/rehabilitation/pediatric-rehabilitation-thiruvallur" },
  { label: "Neurological Rehabilitation", href: "/rehabilitation/neurological-rehabilitation-thiruvallur" },
  { label: "Orthopedic & Musculoskeletal Rehabilitation", href: "/rehabilitation/orthopedic-musculoskeletal-rehabilitation-thiruvallur" },
  { label: "Geriatric Rehabilitation", href: "/rehabilitation/geriatric-rehabilitation-thiruvallur" },
];

export const footerCompanyLinks: NavLink[] = [
  { label: "About Us", href: "/about" },
  { label: "Our Approach", href: "/about/approach" },
  { label: "Why Choose AXON", href: "/about/why-choose-axon" },
  { label: "Our Team", href: "/our-team" },
  { label: "Conditions We Support", href: "/conditions" },
  { label: "Gallery", href: "/gallery" },
  { label: "Testimonials", href: "/testimonials" },
  { label: "Blogs", href: "/blogs" },
  { label: "Careers", href: "/careers" },
];
