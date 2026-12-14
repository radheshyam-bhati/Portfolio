import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Keyboard, X } from 'lucide-react';

const rows = [
  [...'1234567890', 'Backspace'],
  [...'qwertyuiop', '@'],
  [...'asdfghjkl', '.', ','],
  ['Shift', ...'zxcvbnm', '-', '_'],
  ['Tab', '!', '?', 'Space', "'", '/', '+', ':'],
];
const fields = ['name', 'email', 'message'];

function reveal(field) {
  field.focus({ preventScroll: true });
  const viewport = field.closest('.monitor-content');
  if (!viewport) return;
  const bounds = viewport.getBoundingClientRect();
  const rect = field.getBoundingClientRect();
  if (rect.top < bounds.top || rect.bottom > bounds.bottom) {
    viewport.scrollTop += rect.top - bounds.top - (bounds.height - rect.height) / 2;
  }
}

function scrollToKeyboard(form) {
  const panel = form.parentElement;
  const section = panel.closest('#contact');
  const compact = panel.offsetHeight + 215 > window.innerHeight;
  const destination = compact ? panel : section;
  const top = destination.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: top - (compact ? 105 : 0), behavior: 'instant' });
}

export default function ContactKeyboard({ keyboardRef, screenRef, formRef, fieldRef }) {
  const [visible, setVisible] = useState(false);
  const [shift, setShift] = useState(false);
  const trigger = useRef(null);

  function show() {
    if (visible && !screenRef) scrollToKeyboard(formRef.current);
    setVisible(true);
    reveal(fieldRef.current || formRef.current.elements.namedItem('name'));
  }

  useLayoutEffect(() => {
    if (!visible || screenRef) return;
    scrollToKeyboard(formRef.current);
  }, [visible, screenRef, formRef]);

  useEffect(() => {
    if (!visible || !screenRef) return;
    const observer = new ResizeObserver(() => {
      const field = fieldRef.current;
      if (field && field === document.activeElement) reveal(field);
    });
    observer.observe(screenRef.current);
    return () => observer.disconnect();
  }, [visible, fieldRef, screenRef]);

  function dismiss(restore = false) {
    setVisible(false);
    setShift(false);
    if (restore) (fieldRef.current || trigger.current)?.focus({ preventScroll: true });
  }

  useImperativeHandle(keyboardRef, () => ({
    show,
    dismiss,
    activeField: () => fieldRef.current === document.activeElement,
  }));

  function press(key) {
    const field = fieldRef.current || formRef.current.elements.namedItem('name');
    if (key === 'Shift') {
      setShift(!shift);
      reveal(field);
      return;
    }
    if (key === 'Tab') {
      const next = (fields.indexOf(field.name) + (shift ? -1 : 1) + fields.length) % fields.length;
      setShift(false);
      reveal(formRef.current.elements.namedItem(fields[next]));
      return;
    }

    const { value, selectionStart, selectionEnd } = field;
    let start = selectionStart;
    let insert = key === 'Space' ? ' ' : key;
    if (key === 'Backspace') {
      insert = '';
      if (start === selectionEnd && start > 0) {
        start -= Array.from(value.slice(0, start)).at(-1).length;
      }
    }
    reveal(field);
    field.setRangeText(insert, start, selectionEnd, 'end');
    // Keep React's input tracking in sync when switching between virtual and physical keys.
    field.dispatchEvent(new InputEvent('input', {
      bubbles: true,
      inputType: insert ? 'insertText' : 'deleteContentBackward',
    }));
    setShift(false);
  }

  const host = screenRef ? screenRef.current : formRef.current?.parentElement;
  return (
    <>
      <button
        type="button"
        className="keyboard-toggle"
        ref={trigger}
        aria-expanded={visible}
        onClick={() => visible ? dismiss(true) : show()}
      >
        <Keyboard size={16} /> {visible ? 'Hide keyboard' : 'Show keyboard'}
      </button>
      {visible && host && createPortal(
        <div
          className="contact-keyboard"
          role="group"
          aria-label="On-screen keyboard"
          onPointerDown={(event) => event.preventDefault()}
          onKeyDown={(event) => {
            if (event.key === 'Escape') dismiss(true);
          }}
        >
          <div className="keyboard-row">
            <strong>Contact keyboard</strong>
            <button type="button" aria-label="Dismiss keyboard" onClick={() => dismiss(true)}><X size={16} /></button>
          </div>
          {rows.map((row) => (
            <div className="keyboard-row" key={row[0]}>
              {row.map((key) => {
                const label = shift && key.length === 1 ? key.toUpperCase() : key;
                return (
                  <button
                    type="button"
                    key={key}
                    aria-pressed={key === 'Shift' ? shift : undefined}
                    onClick={() => press(label)}
                    className={key === 'Space' ? 'space-key' : undefined}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          ))}
        </div>,
        host,
      )}
    </>
  );
}
