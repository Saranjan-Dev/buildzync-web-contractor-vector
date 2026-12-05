import { Injectable, signal } from '@angular/core';
import type { ToastMessage, ToastType } from '../../data/models';

const DEFAULT_TOAST_DURATION_MS = 4200;

@Injectable({ providedIn: 'root' })
export class ToastService {
  readonly toasts = signal<readonly ToastMessage[]>([]);

  private readonly timers = new Map<string, ReturnType<typeof setTimeout>>();

  show(type: ToastType, title: string, message?: string, durationMs = DEFAULT_TOAST_DURATION_MS): string {
    const id = this.generateId();
    const entry: ToastMessage = { id, type, title, message };
    this.toasts.update((items) => [...items, entry]);

    if (durationMs > 0) {
      const timer = setTimeout(() => this.dismiss(id), durationMs);
      this.timers.set(id, timer);
    }

    return id;
  }

  success(title: string, message?: string): string {
    return this.show('success', title, message);
  }

  error(title: string, message?: string): string {
    return this.show('error', title, message);
  }

  warning(title: string, message?: string): string {
    return this.show('warning', title, message);
  }

  info(title: string, message?: string): string {
    return this.show('info', title, message);
  }

  dismiss(id: string): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this.toasts.update((items) => items.filter((item) => item.id !== id));
  }

  clear(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this.toasts.set([]);
  }

  private generateId(): string {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `toast-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  }
}
