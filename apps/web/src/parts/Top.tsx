export default function Top({ name }: { name: string }) {
  return (
    <header className="top">
      <a href="#/">Back to {name}</a>
    </header>
  );
}
