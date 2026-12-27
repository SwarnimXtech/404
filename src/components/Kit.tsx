import type { ReactNode } from 'react';
import { Accordion } from '@base-ui/react/accordion';
import { Dialog } from '@base-ui/react/dialog';
import { Toast } from '@base-ui/react/toast';
import { Toggle } from '@base-ui/react/toggle';
import { ToggleGroup } from '@base-ui/react/toggle-group';
import { ChevronDown, X } from 'lucide-react';

/**
 * The site's look on top of Base UI (https://base-ui.com), which brings the keyboard, focus and screen
 * reader behaviour. It adds no style elements for these parts, so the strict content rules stay as they are.
 */

/** Rows that open one at a time. */
export function Folds({ items, open }: { items: { id: string; title: ReactNode; body: ReactNode }[]; open?: string }) {
  return (
    <Accordion.Root defaultValue={open ? [open] : []} className="border-t border-line">
      {items.map((x) => (
        <Accordion.Item key={x.id} value={x.id} className="border-b border-line">
          <Accordion.Header className="m-0 text-base! leading-normal! tracking-normal!">
            <Accordion.Trigger className="group flex min-h-14 w-full items-center justify-between gap-4 py-3.5 text-start font-body text-base font-semibold text-navy">
              {x.title}
              <ChevronDown size={18} className="flex-none text-quiet transition-transform group-data-[panel-open]:rotate-180" aria-hidden="true" />
            </Accordion.Trigger>
          </Accordion.Header>
          <Accordion.Panel className="fold"><div className="pb-5">{x.body}</div></Accordion.Panel>
        </Accordion.Item>
      ))}
    </Accordion.Root>
  );
}

/** One choice out of a few. */
export function Pick<T extends string>({ label, options, value, onPick, wide }: { label: string; options: readonly (readonly [T, string])[]; value: T | null; onPick: (v: T) => void; wide?: boolean }) {
  return (
    <ToggleGroup aria-label={label} value={value ? [value] : []} onValueChange={(v) => v[0] && onPick(v[0] as T)} className={wide ? 'grid gap-2.5 sm:grid-cols-2' : 'flex flex-wrap gap-2'}>
      {options.map(([id, name]) => <Toggle key={id} value={id} className={wide ? 'pick' : 'chip'}>{name}</Toggle>)}
    </ToggleGroup>
  );
}

/** A small window over the page. Escape, a click outside and the cross close it, and focus goes back to where it was. */
export function Sheet({ open, onClose, title, close, children }: { open: boolean; onClose: () => void; title: string; close: string; children: ReactNode }) {
  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className="shade" />
        <Dialog.Popup className="sheet">
          <div className="flex items-start justify-between gap-4">
            <Dialog.Title className="text-[1.375rem]">{title}</Dialog.Title>
            <Dialog.Close aria-label={close} className="-mt-2 -mr-2 grid size-11 flex-none place-items-center rounded-full text-quiet hover:bg-mist hover:text-navy"><X size={20} aria-hidden="true" /></Dialog.Close>
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const toasts = Toast.createToastManager();
/** A short note that something was done. It goes away by itself. */
export const note = (text: string) => void toasts.add({ description: text, timeout: 6000 });
function List() {
  const { toasts: list } = Toast.useToastManager();
  return list.map((x) => <Toast.Root key={x.id} toast={x} className="toast"><Toast.Description /></Toast.Root>);
}
export function Notes({ children }: { children: ReactNode }) {
  return (
    <Toast.Provider toastManager={toasts} limit={1}>
      {children}
      <Toast.Portal><Toast.Viewport className="toasts"><List /></Toast.Viewport></Toast.Portal>
    </Toast.Provider>
  );
}
