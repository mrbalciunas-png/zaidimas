import { BlogPosts } from 'app/components/posts'

export default function Page() {
  return (
    <section>
      <h1 className="mb-8 text-2xl font-semibold tracking-tighter">
        My Portfolio
      </h1>
      <p className="mb-4">
        {`I'm a Vim enthusiast and tab advocate, finding unmatched efficiency in
        Vim's keystroke commands and tabs' flexibility for personal viewing
        preferences. This extends to my support for static typing, where its
        early error detection ensures cleaner code, and my preference for dark
        mode, which eases long coding sessions by reducing eye strain.`}
      </p>

      <div className="my-10 rounded-2xl border border-neutral-200 bg-neutral-50 p-6 dark:border-neutral-800 dark:bg-neutral-900">
        <div className="flex items-center gap-5">
          <div
            aria-label="Testinio žmogeliuko iliustracija"
            role="img"
            className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full bg-sky-100 text-5xl dark:bg-sky-950"
          >
            🧑‍💻
          </div>
          <div>
            <p className="text-xs font-medium uppercase tracking-widest text-sky-600 dark:text-sky-400">
              Testinis profilis
            </p>
            <h2 className="mt-1 text-xl font-semibold tracking-tight">
              Labas, aš Testukas!
            </h2>
            <p className="mt-1 text-sm text-neutral-600 dark:text-neutral-400">
              Aš esu bandomasis žmogeliukas. Smagu susipažinti!
            </p>
          </div>
        </div>
      </div>

      <div className="my-8">
        <BlogPosts />
      </div>
    </section>
  )
}
