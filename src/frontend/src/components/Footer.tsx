export default function Footer() {
  const year = new Date().getFullYear();
  const utm = `utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`;

  return (
    <footer className="border-t border-border mt-auto">
      <div className="max-w-5xl mx-auto px-4 py-4 flex items-center justify-between gap-4">
        <span className="text-xs text-muted-foreground">
          © {year} StudySprout
        </span>
        <span className="text-xs text-muted-foreground">
          Built with ♥ using{" "}
          <a
            href={`https://caffeine.ai?${utm}`}
            target="_blank"
            rel="noopener noreferrer"
            className="underline underline-offset-2 hover:text-foreground"
          >
            caffeine.ai
          </a>
        </span>
      </div>
    </footer>
  );
}
