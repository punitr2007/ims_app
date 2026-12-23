'use client';

import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { BrandMark } from '../brand/BrandMark';

interface BeforeInstallPromptEvent extends Event {
  readonly userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
  prompt(): Promise<void>;
}

const DISMISS_KEY = 'ims_pwa_dismissed_v1';

/** Offers "Add to home screen": the native prompt on Chromium, short written steps on iOS Safari. */
export function PWAInstallBanner() {
  const [prompt, setPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isIOS, setIsIOS] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true;
    if (standalone) return;

    const until = Number(localStorage.getItem(DISMISS_KEY) || 0);
    if (Date.now() < until) return;

    const ios = /iphone|ipad|ipod/.test(window.navigator.userAgent.toLowerCase());
    setIsIOS(ios);

    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };
    const onInstalled = () => setVisible(false);
    window.addEventListener('beforeinstallprompt', onPrompt);
    window.addEventListener('appinstalled', onInstalled);

    const timer = ios ? setTimeout(() => setVisible(true), 3500) : undefined;
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt);
      window.removeEventListener('appinstalled', onInstalled);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const dismiss = () => {
    setVisible(false);
    localStorage.setItem(DISMISS_KEY, String(Date.now() + 48 * 3600 * 1000));
  };

  const install = async () => {
    if (!prompt) return;
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome === 'accepted') setVisible(false);
    setPrompt(null);
  };

  if (!visible) return null;

  return (
    <div className="install" role="dialog" aria-label="Install NSUT Circulars">
      <BrandMark size={32} />
      <p className="min-w-0 flex-1">
        <strong>Add NSUT Circulars to your home screen</strong>
        {isIOS ? 'In Safari, tap Share, then Add to Home Screen.' : 'Opens like an app and works offline.'}
      </p>
      {!isIOS && prompt && (
        <button type="button" className="btn btn-primary" onClick={install}>
          Install
        </button>
      )}
      <button type="button" className="icon-btn lg" onClick={dismiss} aria-label="Dismiss">
        <X className="w-4 h-4" />
      </button>
    </div>
  );
}
