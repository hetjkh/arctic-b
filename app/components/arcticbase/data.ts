export const studioLinks = [
  { label: "Home", href: "/arcticbase" },
  { label: "Services", href: "/arcticbase/services" },
  { label: "People", href: "/arcticbase/people" },
] as const;

export const studio = {
  name: "Arctic Base",
  tag: "Creative Studio",
  email: "hello@arcticbase.studio",
  line: "Websites, products, films and everything in between.",
  logo: "/images/arcticbase/reference/arctic-base-logo.webp",
  portfolio: "https://arctic-ashy.vercel.app/portfolio",
};

export const disciplines = [
  {
    id: "web",
    title: "Web & App",
    line: "Digital experiences with a point of view.",
    text: "We design and build websites, shops and apps that feel effortless to use and give your brand room to speak.",
    image: "/images/arcticbase/reference/digital-atelier.webp",
    offers: ["Website design & development", "Web & mobile apps", "E-commerce", "Ongoing support"],
  },
  {
    id: "brand",
    title: "Brand Design",
    line: "An identity you can grow into.",
    text: "We find what makes your brand distinctive and build a visual identity that holds together wherever people meet it.",
    image: "/images/arcticbase/reference/brand-makers.webp",
    offers: ["Strategy & positioning", "Logo & identity systems", "Art direction", "Brand guidelines"],
  },
  {
    id: "graphic",
    title: "Graphic Design",
    line: "Make the idea visible.",
    text: "From a single poster to a full campaign, we bring clarity and character to the details people actually see.",
    image: "/images/arcticbase/reference/design-muse.webp",
    offers: ["Digital & print design", "Campaign visuals", "Packaging & publications", "Editorial design"],
  },
  {
    id: "social",
    title: "Social",
    line: "Give people something to stop for.",
    text: "We bring strategy, personality and a clear voice to the content that starts conversations with your audience.",
    image: "/images/arcticbase/reference/social-muse.webp",
    offers: ["Social strategy", "Content & campaigns", "Community management", "Paid social & reporting"],
  },
  {
    id: "video",
    title: "Film & Motion",
    line: "A story worth pressing play on.",
    text: "From the opening idea to the final edit, we shape moving images for the screens your audience spends time with.",
    image: "/images/arcticbase/reference/film-makers.webp",
    offers: ["Concepts & scripts", "Direction & production", "Editing & motion graphics", "Brand films & short-form video"],
  },
] as const;

export const works = [
  { title: "Satocci", note: "Retail tech · Website & product film", file: "satocci", href: "https://www.satocci.com/" },
  { title: "The Unicorn", note: "Enterprise technology · Website", file: "unicorn", href: "https://www.theunicorn.global/" },
  { title: "Wings & Wheels", note: "Travel · Website & social", file: "wwtravels", href: "https://wwtravels.net/" },
  { title: "The Unboxing", note: "Luxury gifting · Website & catalogue", file: "unboxing", href: "https://www.theunboxing.ae/" },
  { title: "Little Diamond", note: "Education · Website & illustration", file: "little-diamond", href: "https://www.littlediamondnursery.ae/" },
  { title: "ePaid", note: "Fintech · Website & bilingual UI", file: "epaid", href: "https://epaid.sa/" },
  { title: "Echo", note: "AI platform · Website & product UI", file: "echo", href: "https://www.theecho.global/" },
] as const;

export const people = [
  {
    name: "Maya Rinaldi",
    role: "Co-founder & Creative Director",
    bio: "Maya leads brand strategy, identity and art direction. She turns the beginnings of an idea into a clear creative direction.",
  },
  {
    name: "Theo Marchetti",
    role: "Co-founder & Technology Director",
    bio: "Theo leads development, product and production. He brings design to life across websites, apps and campaigns.",
  },
] as const;
