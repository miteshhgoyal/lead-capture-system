/** Every public link in the header, the footer and the info pages. Home sections use `/#id` so they work from any page. */
export const JOIN_HREF = "/join";
export const LOGIN_HREF = "/partner/login";

export const NAV = [["/#deal", "How it works"], ["/#earnings", "Earnings"], ["/#portal", "Portal"], ["/#faq", "Questions"]] as const;

export const INFO_PAGES = [
  ["/about", "About"],
  ["/contact", "Contact"],
  ["/partner-rules", "Partner rules"],
  ["/terms", "Terms of Service"],
  ["/privacy", "Privacy Policy"],
  ["/cookies", "Cookies"],
  ["/disclaimer", "Risk and earnings"],
  ["/data-deletion", "Data deletion"],
] as const;

export const FOOTER = [
  { title: "Program", links: NAV },
  { title: "Partners", links: [[JOIN_HREF, "Become a Partner"], [LOGIN_HREF, "Sign in"], ["/partner-rules", "Partner rules"]] },
  { title: "Company", links: [["/about", "About"], ["/contact", "Contact"]] },
  { title: "Legal", links: [["/terms", "Terms"], ["/privacy", "Privacy"], ["/cookies", "Cookies"], ["/disclaimer", "Risk and earnings"], ["/data-deletion", "Data deletion"]] },
] as const;
