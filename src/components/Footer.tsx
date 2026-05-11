import { Link } from "@tanstack/react-router";

export function Footer() {
  return (
    <footer className="mt-20 border-t border-zinc-800/40 bg-transparent text-zinc-400">
      <div className="mx-auto max-w-7xl px-6 py-12">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-2">
          <div>
            <h3 className="mb-3 text-lg font-semibold text-white">Stay in the edit</h3>
            <p className="mb-4 text-sm text-zinc-400">
              Sign up for exclusive drops and curated style edits.
            </p>
            <form className="flex w-full max-w-md gap-2">
              <input
                aria-label="Email"
                placeholder="Your email"
                className="flex-1 rounded-none border border-zinc-800 bg-transparent px-3 py-2 text-white placeholder:text-zinc-500"
              />
              <button className="rounded-none border border-zinc-800 bg-transparent px-4 py-2 text-sm text-white transition hover:bg-white hover:text-black">
                Subscribe
              </button>
            </form>
          </div>
          <div className="flex flex-col items-start justify-center">
            <div className="mb-4 grid grid-cols-2 gap-6 text-sm text-zinc-400">
              <div className="space-y-2">
                <Link to="/about" className="block hover:text-white">
                  About
                </Link>
                <Link to="/products" className="block hover:text-white">
                  Collections
                </Link>
                <Link to="/auth" className="block hover:text-white">
                  Contact
                </Link>
              </div>
              <div className="space-y-2">
                <Link to="/" className="block hover:text-white">
                  Terms
                </Link>
                <Link to="/" className="block hover:text-white">
                  Privacy
                </Link>
                <Link to="/" className="block hover:text-white">
                  Help
                </Link>
              </div>
            </div>
            <div className="mt-auto text-sm text-zinc-500">
              © {new Date().getFullYear()} VOGUE VENEER. All rights reserved.
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
