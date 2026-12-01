/** Public legal pages (privacy, terms, data deletion): a narrow reading column. Google and Meta reviewers read these. */
export default function LegalLayout({ children }: { children: React.ReactNode }) {
  return <div className="mx-auto max-w-[860px] px-4 pt-12 pb-16">{children}</div>;
}
