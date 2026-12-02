'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { motion } from 'framer-motion';
import { X } from 'lucide-react';
import { useLocale } from '@/components/shared/Language';
import { EASE_OUT_EXPO } from '@/components/shared/Motion';

export function Modal({
  title,
  children,
  close,
  wide = false,
  drawer = false,
}: {
  title: string;
  children: React.ReactNode;
  close: () => void;
  wide?: boolean;
  drawer?: boolean;
}) {
  const { t } = useLocale();
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay asChild>
          <motion.div
            className="veil"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.18 }}
          />
        </Dialog.Overlay>
        <div className={drawer ? 'modal-host modal-host-drawer' : 'modal-host'}>
          <Dialog.Content aria-describedby={undefined} asChild>
            <motion.div
              className={
                drawer
                  ? 'modal modal-drawer'
                  : 'modal ' + (wide ? 'modal-wide' : '')
              }
              initial={
                drawer
                  ? { opacity: 0, x: 48 }
                  : { opacity: 0, y: 14, scale: 0.97 }
              }
              animate={
                drawer
                  ? { opacity: 1, x: 0 }
                  : { opacity: 1, y: 0, scale: 1 }
              }
              transition={{ duration: 0.24, ease: EASE_OUT_EXPO }}
            >
              <div className="modal-head">
                <Dialog.Title>{title}</Dialog.Title>
                <Dialog.Close className="icon-btn" aria-label={t('Close dialog')}>
                  <X size={18} />
                </Dialog.Close>
              </div>
              {children}
            </motion.div>
          </Dialog.Content>
        </div>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
