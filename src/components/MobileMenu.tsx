import { useRef } from 'react'
import { ButtonLink } from '@/components/ui/Button'
import { navLinks } from '@/components/navLinks'

/**
 * Full-screen menu on a native <dialog>: showModal() gives focus trapping, Esc to close and an
 * inert page behind it for free. Inert doesn't stop scrolling, though: Lenis is told to ignore
 * wheel/touch on the dialog (data-lenis-prevent) and the root is locked while it's open.
 */
export function MobileMenu() {
  const dialog = useRef<HTMLDialogElement>(null)
  const close = () => dialog.current?.close()
  const open = () => {
    document.documentElement.style.overflow = 'hidden'
    dialog.current?.showModal()
  }
  // Fires for every way of closing: the button, a link, Esc.
  const unlock = () => {
    document.documentElement.style.overflow = ''
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="flex h-10 items-center gap-2 px-1 font-mono text-[0.6875rem] tracking-[0.16em] uppercase md:hidden"
        aria-haspopup="dialog"
      >
        Menu
      </button>

      <dialog
        ref={dialog}
        aria-label="Menu"
        data-lenis-prevent
        onClose={unlock}
        className="m-0 h-dvh max-h-none w-screen max-w-none bg-void/95 text-ink opacity-0 backdrop-blur-xl transition-[opacity,display,overlay] transition-discrete duration-500 ease-orbit backdrop:bg-transparent open:opacity-100 starting:open:opacity-0"
      >
        <div className="flex h-full flex-col px-gutter pt-6 pb-10">
          <div className="flex h-14 items-center justify-end">
            <button
              type="button"
              onClick={close}
              className="h-10 px-1 font-mono text-[0.6875rem] tracking-[0.16em] uppercase"
            >
              Close
            </button>
          </div>
          <nav aria-label="Mobile" className="mt-10 flex-1">
            <ul className="space-y-2">
              {navLinks.map((link, i) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={close}
                    className="flex items-baseline gap-4 py-2 font-display text-display-md"
                  >
                    <span className="font-mono text-eyebrow text-sun">
                      {String(i + 1).padStart(2, '0')}
                    </span>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <ButtonLink href="/reserve" arrow className="w-full">
            Reserve a seat
          </ButtonLink>
        </div>
      </dialog>
    </>
  )
}
