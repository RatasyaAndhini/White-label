import { useEffect } from 'react';

/**
 * Mengunci scroll halaman belakang (document.body & document.documentElement)
 * setiap kali ada modal/pop-card overlay (.fixed.inset-0) terbuka di seluruh aplikasi.
 * Mengkompensasi lebar scrollbar agar layout tidak bergeser ke samping.
 */
export default function GlobalModalScrollLock() {
  useEffect(() => {
    let isLocked = false;
    let prevBodyOverflow = '';
    let prevBodyPaddingRight = '';
    let prevHtmlOverflow = '';

    const hasOpenModal = () => {
      const overlays = document.querySelectorAll('div.fixed.inset-0');
      for (const el of overlays) {
        const style = window.getComputedStyle(el);
        if (style.display !== 'none' && style.visibility !== 'hidden') {
          return true;
        }
      }
      return false;
    };

    const lockScroll = () => {
      if (isLocked) return;
      isLocked = true;
      prevBodyOverflow = document.body.style.overflow;
      prevBodyPaddingRight = document.body.style.paddingRight;
      prevHtmlOverflow = document.documentElement.style.overflow;

      const scrollbarWidth =
        window.innerWidth - document.documentElement.clientWidth;

      document.body.style.overflow = 'hidden';
      document.documentElement.style.overflow = 'hidden';
      if (scrollbarWidth > 0) {
        document.body.style.paddingRight = `${scrollbarWidth}px`;
      }
    };

    const unlockScroll = () => {
      if (!isLocked) return;
      isLocked = false;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.paddingRight = prevBodyPaddingRight;
      document.documentElement.style.overflow = prevHtmlOverflow;
    };

    const syncScrollLock = () => {
      if (hasOpenModal()) {
        lockScroll();
      } else {
        unlockScroll();
      }
    };

    syncScrollLock();

    const observer = new MutationObserver(() => {
      syncScrollLock();
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ['class', 'style'],
    });

    const handleKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      const overlays = Array.from(document.querySelectorAll('div.fixed.inset-0'));
      const visibleOverlays = overlays.filter((el) => {
        const style = window.getComputedStyle(el);
        return style.display !== 'none' && style.visibility !== 'hidden';
      });
      if (visibleOverlays.length > 0) {
        const topOverlay = visibleOverlays[visibleOverlays.length - 1];
        topOverlay.click();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      observer.disconnect();
      unlockScroll();
    };
  }, []);

  return null;
}
