import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/about")({
  head: () => ({ meta: [{ title: "About — VOGUE VENEER" }] }),
  component: About,
});

function About() {
  return (
    <div className="mx-auto max-w-5xl px-6 py-20 text-white">
      <header className="mb-12">
        <h1
          className="text-5xl font-semibold"
          style={{ fontFamily: "Playfair Display, Georgia, serif" }}
        >
          OUR STORY
        </h1>
        <p className="mt-4 max-w-2xl text-lg text-white/70">
          Vogue Veneer curates modern luxury — thoughtfully crafted garments and objects that stand
          the test of time. We blend heritage craftsmanship with contemporary design to create
          pieces for a lifetime.
        </p>
      </header>

      <section className="grid gap-12 lg:grid-cols-2">
        <div>
          <h2 className="mb-3 text-2xl font-semibold">A refined approach</h2>
          <p className="text-white/70">
            We believe in fewer, better things. Each season we select a small edit of items with
            impeccable materials and considered details.
          </p>
        </div>
        <div>
          <h2 className="mb-3 text-2xl font-semibold">Sustainable by design</h2>
          <p className="text-white/70">
            Our partners are chosen for ethical production and longevity — not for trends. We
            prioritize responsibly sourced materials and transparent practices.
          </p>
        </div>
      </section>

      <footer className="mt-16 text-sm text-white/60">
        <Link to="/" className="underline">
          Back to home
        </Link>
      </footer>
    </div>
  );
}
